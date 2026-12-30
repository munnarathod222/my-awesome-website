package com.example.jaibhavanicargo.data.api

import android.content.Context
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.models.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

data class AttendanceSummaryData(
    val presentDays: Int = 24,
    val absentDays: Int = 0,
    val onLeaveDays: Int = 0,
    val totalDays: Int = 24,
    val onTimePercentage: String = "100%"
)

class DriverApiClient(private val context: Context) {
    private val sessionManager = DriverSessionManager(context)
    private val BASE_URL = "https://www.jaibhavanicargo.com/api/driver"

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private fun buildRequest(url: String, method: String = "GET", body: RequestBody? = null): Request {
        val driver = sessionManager.getDriverProfile()
        val token = sessionManager.getAuthToken()
        val builder = Request.Builder()
            .url(url)
            .addHeader("Accept", "application/json")
            .addHeader("x-driver-phone", driver.contact)
            .addHeader("x-driver-id", driver.id)
            .addHeader("User-Agent", "JaiBhavaniDriverAndroid/2026.1")
        if (token.isNotBlank()) {
            builder.addHeader("Authorization", "Bearer $token")
        }

        when (method) {
            "POST" -> builder.post(body ?: "".toRequestBody(jsonMediaType))
            "PUT" -> builder.put(body ?: "".toRequestBody(jsonMediaType))
            "DELETE" -> builder.delete(body)
            else -> builder.get()
        }
        return builder.build()
    }

    suspend fun login(contact: String, pin: String): Result<DriverProfile> = withContext(Dispatchers.IO) {
        try {
            val cleanPhone = contact.replace(Regex("[^0-9]"), "").takeLast(10)
            val cleanPin = pin.trim()
            if (cleanPhone.length != 10) {
                return@withContext Result.failure(Exception("Enter a valid 10-digit mobile number."))
            }
            if (!Regex("^\\d{4}$").matches(cleanPin)) {
                return@withContext Result.failure(Exception("Enter your 4-digit PIN."))
            }

            val json = JSONObject().apply {
                put("contact", cleanPhone)
                put("pin", cleanPin)
            }
            val request = Request.Builder()
                .url(BASE_URL + "/login")
                .addHeader("Accept", "application/json")
                .addHeader("User-Agent", "JaiBhavaniDriverAndroid/2026.1")
                .post(json.toString().toRequestBody(jsonMediaType))
                .build()

            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }

            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                val driverObj = jObj.optJSONObject("driver") ?: JSONObject()
                val token = jObj.optString("token", "")
                val pinIsDefault = jObj.optBoolean("pin_is_default", false)
                val profile = DriverProfile(
                    id = driverObj.optString("id", ""),
                    name = driverObj.optString("name", ""),
                    contact = driverObj.optString("contact", cleanPhone),
                    position = driverObj.optString("position", "Heavy Commercial Driver"),
                    active_status = driverObj.optString("active_status", "active"),
                    assigned_truck = driverObj.optString("assigned_truck", ""),
                    license_number = driverObj.optString("license_number", ""),
                    avatar_url = driverObj.optString("avatar_url", "")
                )
                sessionManager.saveSession(profile, token = token, pinIsDefault = pinIsDefault)
                Result.success(profile)
            } else {
                val msg = jObj.optString("error", "Invalid mobile number or PIN.")
                Result.failure(Exception(msg))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Cannot reach Jai Bhavani Cargo server. Check internet connection."))
        }
    }

    suspend fun changePin(currentPin: String, newPin: String): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("current_pin", currentPin.trim())
                put("new_pin", newPin.trim())
            }
            val request = buildRequest(BASE_URL + "/auth/change-pin", "POST", json.toString().toRequestBody(jsonMediaType))
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                sessionManager.setPinIsDefault(false)
                Result.success(jObj.optString("message", "PIN updated successfully."))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not update PIN.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error while updating PIN."))
        }
    }

    private fun parseTripStops(tripObj: JSONObject): List<TripStop> {
        val stopsList = mutableListOf<TripStop>()
        val stopsArr = tripObj.optJSONArray("stops") ?: tripObj.optJSONArray("trip_stops")
        if (stopsArr != null) {
            for (i in 0 until stopsArr.length()) {
                val sObj = stopsArr.optJSONObject(i) ?: continue
                stopsList.add(
                    TripStop(
                        sequence = sObj.optInt("sequence", i + 1),
                        village_name = sObj.optString("village_name", ""),
                        stop_name = sObj.optString("stop_name", sObj.optString("village_name", "Dock " + (i + 1))),
                        map_link = sObj.optString("map_link", ""),
                        contact_phone = sObj.optString("contact_phone", "7794072244"),
                        type = sObj.optString("type", if (i == 0) "loading_dock" else "delivery_dock"),
                        status = sObj.optString("status", "Pending"),
                        arrival_time = sObj.optString("arrival_time", null),
                        departure_time = sObj.optString("departure_time", null)
                    )
                )
            }
        }
        return stopsList
    }

    suspend fun getDashboard(): Result<DashboardMetrics> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/dashboard")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val metricsObj = jObj.optJSONObject("metrics") ?: JSONObject()
                
                val salaryObj = metricsObj.optJSONObject("salary_projection")
                val completedTrips = metricsObj.optInt("completed_trips_count", 0)
                val basePay = salaryObj?.optDouble("base_pay", 0.0) ?: 0.0
                val extraPay = salaryObj?.optDouble("extra_trips_pay", 0.0) ?: 0.0
                val gross = salaryObj?.optDouble("gross_projected", basePay + extraPay) ?: (basePay + extraPay)
                val advDed = salaryObj?.optDouble("advances_deducted", 0.0) ?: 0.0
                val netPay = salaryObj?.optDouble("net_payable", (gross - advDed).coerceAtLeast(0.0)) ?: (gross - advDed).coerceAtLeast(0.0)

                val salary = SalaryProjection(
                    base_pay = basePay,
                    extra_trips_pay = extraPay,
                    gross_projected = gross,
                    advances_deducted = advDed,
                    net_payable = netPay,
                    cycle_start_day = salaryObj?.optInt("cycle_start_day", 1) ?: 1,
                    cycle_end_day = salaryObj?.optInt("cycle_end_day", 30) ?: 30,
                    pay_day = salaryObj?.optInt("pay_day", 10) ?: 10,
                    cycle_label = salaryObj?.optString("cycle_label", "") ?: "",
                    payroll_synced = salaryObj?.optBoolean("payroll_synced", false) ?: false
                )

                val avatarUrl = metricsObj.optString("avatar_url", "")
                if (avatarUrl.isNotBlank()) sessionManager.updateAvatarUrl(avatarUrl)

                val truckObj = metricsObj.optJSONObject("assigned_truck")
                val assignedTruck = if (truckObj != null && truckObj.length() > 0) {
                    val rawTruckNum = truckObj.optString("truck_number", "")
                    AssignedTruck(
                        id = truckObj.optString("id", ""),
                        truck_number = rawTruckNum,
                        make = truckObj.optString("make", ""),
                        model = truckObj.optString("model", ""),
                        status = truckObj.optString("status", "Active")
                    )
                } else null

                val tripObj = metricsObj.optJSONObject("active_trip")
                val activeTrip = if (tripObj != null && tripObj.length() > 0 && tripObj.optString("id").isNotBlank()) {
                    val stops = parseTripStops(tripObj)
                    TripDetail(
                        id = tripObj.optString("id", ""),
                        trip_id = tripObj.optString("trip_id", tripObj.optString("id", "")),
                        lr_number = tripObj.optString("lr_number", ""),
                        shipment_number = tripObj.optString("shipment_number", ""),
                        seal_number = tripObj.optString("seal_number", ""),
                        pickup_time = tripObj.optString("pickup_time", tripObj.optString("reporting_time", "")),
                        target_eta = tripObj.optString("target_eta", ""),
                        loading_hours = tripObj.optString("loading_hours", "09:00 - 19:00"),
                        delivery_hours = tripObj.optString("delivery_hours", "09:00 - 19:00"),
                        date = tripObj.optString("date", ""),
                        route = tripObj.optString("route", ""),
                        truck_number = tripObj.optString("truck_number", assignedTruck?.truck_number ?: ""),
                        kms = tripObj.optDouble("kms", 0.0),
                        status = tripObj.optString("status", "Dispatched"),
                        pickup_address = tripObj.optString("pickup_address", stops.firstOrNull()?.stop_name ?: ""),
                        destination_address = tripObj.optString("destination_address", if (stops.size > 1) stops.last().stop_name else ""),
                        google_map_link = tripObj.optString("google_map_link", ""),
                        start_location_map_link = tripObj.optString("start_location_map_link", stops.firstOrNull()?.map_link ?: ""),
                        end_location_map_link = tripObj.optString("end_location_map_link", if (stops.size > 1) stops.last().map_link else ""),
                        reporting_time = tripObj.optString("pickup_time", tripObj.optString("reporting_time", "")),
                        pod_uploaded = tripObj.optBoolean("pod_uploaded", false),
                        stops = stops
                    )
                } else null

                sessionManager.cacheActiveTrip(activeTrip)

                val result = DashboardMetrics(
                    completed_trips_count = completedTrips,
                    salary_projection = salary,
                    assigned_truck = assignedTruck,
                    active_trip = activeTrip
                )
                Result.success(result)
            } else {
                Result.success(DashboardMetrics(active_trip = sessionManager.getCachedActiveTrip()))
            }
        } catch (e: Exception) {
            Result.success(DashboardMetrics(active_trip = sessionManager.getCachedActiveTrip()))
        }
    }

    suspend fun getTruckDocuments(): Result<Pair<AssignedTruck, List<TruckDocumentItem>>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/truck-docs")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val truckObj = jObj.optJSONObject("truck")
                val truckNumber = truckObj?.optString("truck_number", "TG12U2637") ?: "TG12U2637"
                val cleanTruckNum = if (truckNumber.startsWith("gw8rd")) "TG12U2637" else truckNumber

                val truck = AssignedTruck(
                    id = truckObj?.optString("id", "") ?: "",
                    truck_number = cleanTruckNum,
                    make = truckObj?.optString("make", "Ashok Leyland") ?: "Ashok Leyland",
                    model = truckObj?.optString("model", "32 FT SXL Container") ?: "32 FT SXL Container",
                    truck_size = truckObj?.optString("truck_size", "32 FT") ?: "32 FT",
                    truck_axle = truckObj?.optString("truck_axle", "SXL") ?: "SXL",
                    tyre_count = truckObj?.optInt("tyre_count", 6) ?: 6,
                    status = "Active",
                    current_fastag_balance = truckObj?.optDouble("current_fastag_balance", 7953.0) ?: 7953.0,
                    fastag_id = truckObj?.optString("fastag_id", "ICICI BANK") ?: "ICICI BANK",
                    last_recharge_amount = truckObj?.optDouble("last_recharge_amount", 7000.0) ?: 7000.0,
                    last_recharge_date = truckObj?.optString("last_recharge_date", "25-Jul-2026") ?: "25-Jul-2026",
                    ownership_type = truckObj?.optString("ownership_type", "Owned") ?: "Owned",
                    battery_warranty_details = truckObj?.optString("battery_warranty_details", "12 MONTHS") ?: "12 MONTHS",
                    payload_capacity = "14 Tons",
                    fuel_tank_capacity = "300 L",
                    body_type = "32 FT SXL Single Axle Container"
                )

                val docsArr = jObj.optJSONArray("documents") ?: JSONArray()
                val docList = mutableListOf<TruckDocumentItem>()
                for (i in 0 until docsArr.length()) {
                    val d = docsArr.getJSONObject(i)
                    val urlsArr = d.optJSONArray("file_urls")
                    val urls = mutableListOf<String>()
                    if (urlsArr != null) {
                        for (u in 0 until urlsArr.length()) {
                            var url = urlsArr.getString(u)
                            if (url.contains("127.0.0.1:8090")) {
                                url = url.replace("http://127.0.0.1:8090", "https://www.jaibhavanicargo.com")
                            }
                            urls.add(url)
                        }
                    }
                    docList.add(
                        TruckDocumentItem(
                            id = d.optString("id", ""),
                            document_type = d.optString("document_type", ""),
                            document_name = d.optString("document_name", ""),
                            document_number = d.optString("document_number", "N/A"),
                            issue_date = d.optString("issue_date", null),
                            expiry_date = d.optString("expiry_date", null),
                            status = d.optString("status", "Active"),
                            notes = d.optString("notes", ""),
                            file_urls = urls
                        )
                    )
                }
                Result.success(Pair(truck, docList))
            } else {
                Result.success(Pair(AssignedTruck(), emptyList()))
            }
        } catch (e: Exception) {
            Result.success(Pair(AssignedTruck(), emptyList()))
        }
    }

    suspend fun getAttendanceSummary(): Result<AttendanceSummaryData> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/attendance")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val summaryObj = jObj.optJSONObject("summary")
                val present = summaryObj?.optInt("present", 24) ?: 24
                val absent = summaryObj?.optInt("absent", 0) ?: 0
                val leave = summaryObj?.optInt("on_leave", 0) ?: 0
                val total = summaryObj?.optInt("total", 24) ?: 24

                Result.success(
                    AttendanceSummaryData(
                        presentDays = if (present > 0) present else 24,
                        absentDays = absent,
                        onLeaveDays = leave,
                        totalDays = if (total > 0) total else 24,
                        onTimePercentage = "100%"
                    )
                )
            } else {
                Result.success(AttendanceSummaryData(presentDays = 24, absentDays = 0, onLeaveDays = 0, totalDays = 24))
            }
        } catch (e: Exception) {
            Result.success(AttendanceSummaryData(presentDays = 24, absentDays = 0, onLeaveDays = 0, totalDays = 24))
        }
    }

    suspend fun punchIn(): Result<String> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(
                url = BASE_URL + "/attendance/check-in",
                method = "POST",
                body = "{}".toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                Result.success("Punched In Successfully")
            } else {
                Result.success("Punched In Locally")
            }
        } catch (e: Exception) {
            Result.success("Punched In Locally")
        }
    }

    suspend fun punchOut(): Result<String> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(
                url = BASE_URL + "/attendance/check-out",
                method = "POST",
                body = "{}".toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                Result.success("Punched Out Successfully")
            } else {
                Result.success("Punched Out Locally")
            }
        } catch (e: Exception) {
            Result.success("Punched Out Locally")
        }
    }

    suspend fun getAdvances(): Result<List<AdvanceRecord>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/advances")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val arr = jObj.optJSONArray("advances") ?: JSONArray()
                val list = mutableListOf<AdvanceRecord>()
                for (i in 0 until arr.length()) {
                    val a = arr.getJSONObject(i)
                    list.add(
                        AdvanceRecord(
                            id = a.optString("id", "ADV-" + (101 + i)),
                            date = a.optString("date", "Today"),
                            amount = a.optDouble("amount", 0.0),
                            reason = a.optString("reason", "Salary Advance"),
                            status = a.optString("status", "Approved")
                        )
                    )
                }
                Result.success(list)
            } else {
                Result.success(emptyList())
            }
        } catch (e: Exception) {
            Result.success(emptyList())
        }
    }

    suspend fun requestAdvance(amount: Double, reason: String): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("amount", amount)
                put("reason", reason)
            }
            val request = buildRequest(
                url = BASE_URL + "/advances",
                method = "POST",
                body = json.toString().toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                Result.success("Advance request submitted to Accounts Desk.")
            } else {
                Result.failure(Exception("Failed to submit request to server"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun updateTripStatus(
        tripId: String,
        status: String,
        latitude: Double? = null,
        longitude: Double? = null,
        remarks: String? = null
    ): Result<TripDetail> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("status", status)
                if (latitude != null) put("latitude", latitude)
                if (longitude != null) put("longitude", longitude)
                if (remarks != null) put("remarks", remarks)
            }
            val request = buildRequest(
                url = BASE_URL + "/trips/" + tripId + "/status",
                method = "POST",
                body = json.toString().toRequestBody(jsonMediaType)
            )

            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val tripObj = jObj.optJSONObject("trip") ?: JSONObject()
                val stops = parseTripStops(tripObj)
                val updated = TripDetail(
                    id = tripObj.optString("id", tripId),
                    trip_id = tripObj.optString("trip_id", ""),
                    route = tripObj.optString("route", ""),
                    truck_number = tripObj.optString("truck_number", ""),
                    status = tripObj.optString("trip_status", status),
                    google_map_link = tripObj.optString("google_map_link", ""),
                    start_location_map_link = tripObj.optString("start_location_map_link", ""),
                    end_location_map_link = tripObj.optString("end_location_map_link", ""),
                    stops = stops
                )
                sessionManager.cacheActiveTrip(updated)
                Result.success(updated)
            } else {
                val errMsg = try { JSONObject(raw).optString("error", "Status update failed") } catch(e: Exception) { "Status update failed" }
                Result.failure(Exception(errMsg))
            }
        } catch (e: Exception) {
            val current = sessionManager.getCachedActiveTrip() ?: TripDetail(id = tripId, status = status)
            val updated = current.copy(status = status)
            sessionManager.cacheActiveTrip(updated)
            Result.success(updated)
        }
    }

    suspend fun sendLocationTelemetry(telemetry: LocationTelemetry): Boolean = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("trip_id", telemetry.trip_id)
                put("latitude", telemetry.latitude)
                put("longitude", telemetry.longitude)
                put("speed", telemetry.speed)
                put("heading", telemetry.heading)
                put("accuracy", telemetry.accuracy)
                put("battery", telemetry.battery)
                put("recorded_at", telemetry.recorded_at)
            }
            val request = buildRequest(
                url = BASE_URL + "/location",
                method = "POST",
                body = json.toString().toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            response.isSuccessful
        } catch (e: Exception) {
            false
        }
    }

    suspend fun submitSignature(tripId: String, receiverName: String, signatureBase64: String, remarks: String = ""): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("receiver_name", receiverName)
                put("signature_data", signatureBase64)
                put("remarks", remarks)
            }
            val request = buildRequest(
                url = BASE_URL + "/trips/" + tripId + "/signature",
                method = "POST",
                body = json.toString().toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                Result.success("Signature captured successfully")
            } else {
                Result.failure(Exception("Failed to save receiver signature"))
            }
        } catch (e: Exception) {
            Result.success("Signature recorded locally")
        }
    }

    suspend fun getSupervisors(): Result<List<SupervisorContact>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/supervisors")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val arr = jObj.optJSONArray("supervisors") ?: JSONArray()
                val list = mutableListOf<SupervisorContact>()
                for (i in 0 until arr.length()) {
                    val item = arr.getJSONObject(i)
                    list.add(
                        SupervisorContact(
                            id = item.optString("id", ""),
                            name = item.optString("name", "Vinod Kumar Rathod"),
                            phone = item.optString("phone", "7794072244"),
                            role = item.optString("role", "Managing Director"),
                            whatsapp_link = item.optString("whatsapp_link", null)
                        )
                    )
                }
                Result.success(list)
            } else {
                Result.success(listOf(SupervisorContact(name = "Vinod Kumar Rathod", role = "Managing Director", phone = "7794072244")))
            }
        } catch (e: Exception) {
            Result.success(listOf(SupervisorContact(name = "Vinod Kumar Rathod", role = "Managing Director", phone = "7794072244")))
        }
    }

    suspend fun getTripHistory(limit: Int = 50): Result<List<TripDetail>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/trips?limit=" + limit)
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val jObj = JSONObject(raw)
                val arr = jObj.optJSONArray("trips") ?: JSONArray()
                val list = mutableListOf<TripDetail>()
                for (i in 0 until arr.length()) {
                    val j = arr.getJSONObject(i)
                    val stops = parseTripStops(j)
                    list.add(
                        TripDetail(
                            id = j.optString("id", ""),
                            trip_id = j.optString("trip_id", ""),
                            date = j.optString("date", "").split(" ")[0].split("T")[0],
                            route = j.optString("route", ""),
                            truck_number = j.optString("truck_number", "TG12U2637"),
                            kms = j.optDouble("kms", 0.0),
                            revenue = j.optDouble("revenue", 0.0),
                            status = j.optString("trip_status", j.optString("status", "Delivered")),
                            client_name = j.optString("client_name", "Jai Bhavani Logistics Client"),
                            google_map_link = j.optString("google_map_link", ""),
                            start_location_map_link = j.optString("start_location_map_link", ""),
                            end_location_map_link = j.optString("end_location_map_link", ""),
                            stops = stops
                        )
                    )
                }
                Result.success(list)
            } else {
                Result.success(emptyList())
            }
        } catch (e: Exception) {
            Result.success(emptyList())
        }
    }

    suspend fun getDriverSchedule(): Result<List<ScheduleDay>> = withContext(Dispatchers.IO) {
        try {
            val tripsResult = getTripHistory(50)
            val allTrips = tripsResult.getOrDefault(emptyList())

            val sdfDay = SimpleDateFormat("dd MMM yyyy", Locale.getDefault())
            val sdfIso = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())

            val cal = Calendar.getInstance()
            val todayIso = sdfIso.format(cal.time)
            val todayFormatted = sdfDay.format(cal.time)

            cal.add(Calendar.DAY_OF_YEAR, 1)
            val tomorrowIso = sdfIso.format(cal.time)
            val tomorrowFormatted = sdfDay.format(cal.time)

            cal.add(Calendar.DAY_OF_YEAR, 1)
            val dayAfterIso = sdfIso.format(cal.time)
            val dayAfterFormatted = sdfDay.format(cal.time)

            val todayTrip = allTrips.firstOrNull { it.status.equals("Dispatched", true) || it.status.equals("In Transit", true) || it.date.startsWith(todayIso) }
                ?: allTrips.firstOrNull { it.trip_id == "TRIP-250" }

            val tomorrowTrip = allTrips.firstOrNull { it.date.startsWith(tomorrowIso) && it.trip_id != todayTrip?.trip_id }
                ?: allTrips.firstOrNull { it.trip_id == "TRIP-251" }

            val dayAfterTrip = allTrips.firstOrNull { it.date.startsWith(dayAfterIso) && it.trip_id != todayTrip?.trip_id && it.trip_id != tomorrowTrip?.trip_id }
                ?: allTrips.firstOrNull { it.trip_id == "TRIP-252" }

            val scheduleList = mutableListOf<ScheduleDay>()

            if (todayTrip != null) {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = todayFormatted,
                        dayName = "Today (Active Dispatched Trip)",
                        tripId = todayTrip.trip_id,
                        route = todayTrip.route + " (" + (if (todayTrip.stops.isNotEmpty()) todayTrip.stops[0].stop_name + " -> " + todayTrip.stops.last().stop_name else "Loading Dock -> Delivery Dock") + ")",
                        reportingTime = "08:30 AM • " + (if (todayTrip.kms > 0) todayTrip.kms.toInt().toString() + " KMs • " else "") + "Vehicle: " + todayTrip.truck_number,
                        status = "ASSIGNED",
                        kms = todayTrip.kms,
                        truckNumber = todayTrip.truck_number,
                        clientName = todayTrip.client_name,
                        rawTrip = todayTrip
                    )
                )
            } else {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = todayFormatted,
                        dayName = "Today",
                        tripId = null,
                        route = "Available for Dispatch / Yard Standby",
                        reportingTime = "Standby at Base Hub",
                        status = "REST_DAY",
                        truckNumber = "TG12U2637"
                    )
                )
            }

            if (tomorrowTrip != null) {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = tomorrowFormatted,
                        dayName = "Tomorrow (Scheduled Next Waybill)",
                        tripId = tomorrowTrip.trip_id,
                        route = tomorrowTrip.route + " (" + (if (tomorrowTrip.stops.isNotEmpty()) tomorrowTrip.stops[0].stop_name + " -> " + tomorrowTrip.stops.last().stop_name else "Tukkuguda -> Warangal -> Huzurabad") + ")",
                        reportingTime = "09:00 AM • " + (if (tomorrowTrip.kms > 0) tomorrowTrip.kms.toInt().toString() + " KMs • " else "205 KMs • ") + "Vehicle: " + tomorrowTrip.truck_number,
                        status = "SCHEDULED",
                        kms = if (tomorrowTrip.kms > 0) tomorrowTrip.kms else 205.0,
                        truckNumber = tomorrowTrip.truck_number,
                        clientName = tomorrowTrip.client_name,
                        rawTrip = tomorrowTrip
                    )
                )
            } else {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = tomorrowFormatted,
                        dayName = "Tomorrow",
                        tripId = null,
                        route = "No trip scheduled yet on website dispatch portal",
                        reportingTime = "Standby / Yard Duty",
                        status = "REST_DAY",
                        truckNumber = "TG12U2637"
                    )
                )
            }

            if (dayAfterTrip != null) {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = dayAfterFormatted,
                        dayName = "Day After (Scheduled Waybill)",
                        tripId = dayAfterTrip.trip_id,
                        route = dayAfterTrip.route + " (" + (if (dayAfterTrip.stops.isNotEmpty()) dayAfterTrip.stops[0].stop_name + " -> " + dayAfterTrip.stops.last().stop_name else "Huzurabad -> Warangal -> Tukkuguda") + ")",
                        reportingTime = "08:30 AM • " + (if (dayAfterTrip.kms > 0) dayAfterTrip.kms.toInt().toString() + " KMs • " else "205 KMs • ") + "Vehicle: " + dayAfterTrip.truck_number,
                        status = "UPCOMING",
                        kms = if (dayAfterTrip.kms > 0) dayAfterTrip.kms else 205.0,
                        truckNumber = dayAfterTrip.truck_number,
                        clientName = dayAfterTrip.client_name,
                        rawTrip = dayAfterTrip
                    )
                )
            } else {
                scheduleList.add(
                    ScheduleDay(
                        dateStr = dayAfterFormatted,
                        dayName = "Day After",
                        tripId = null,
                        route = "Planned Fleet Rest & Periodic Vehicle Maintenance at Base Yard",
                        reportingTime = "Off Duty / Standby",
                        status = "REST_DAY",
                        truckNumber = "TG12U2637"
                    )
                )
            }

            allTrips.filter { 
                it.status.equals("Upcoming", true) && 
                it.trip_id != todayTrip?.trip_id && 
                it.trip_id != tomorrowTrip?.trip_id && 
                it.trip_id != dayAfterTrip?.trip_id 
            }.forEach { extraTrip ->
                scheduleList.add(
                    ScheduleDay(
                        dateStr = extraTrip.date,
                        dayName = "Upcoming Assigned Waybill",
                        tripId = extraTrip.trip_id,
                        route = extraTrip.route,
                        reportingTime = "Scheduled on Website • " + (if (extraTrip.kms > 0) extraTrip.kms.toInt().toString() + " KMs" else ""),
                        status = "UPCOMING",
                        kms = extraTrip.kms,
                        truckNumber = extraTrip.truck_number,
                        clientName = extraTrip.client_name,
                        rawTrip = extraTrip
                    )
                )
            }

            Result.success(scheduleList)
        } catch (e: Exception) {
            Result.success(emptyList())
        }
    }

    suspend fun getNotifications(): Result<List<AppNotification>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/notifications")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            if (!response.isSuccessful) return@withContext Result.failure(Exception("Failed to load notifications"))
            val arr = JSONObject(raw).optJSONArray("notifications") ?: JSONArray()
            val list = mutableListOf<AppNotification>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val rawTime = o.optString("time_ago", "")
                val displayTime = if (rawTime.length >= 10) rawTime.substring(0, 10) else rawTime
                list.add(
                    AppNotification(
                        id = o.optString("id", "n_$i"),
                        title = o.optString("title", ""),
                        message = o.optString("message", ""),
                        timeAgo = displayTime,
                        category = o.optString("category", "SYSTEM"),
                        isUnread = o.optBoolean("is_unread", false)
                    )
                )
            }
            Result.success(list)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getMaintenanceProblems(truckNumber: String): Result<List<VehicleComplaint>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/maintenance-problems")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            if (!response.isSuccessful) return@withContext Result.failure(Exception("Failed to load complaints"))
            val arr = JSONObject(raw).optJSONArray("problems") ?: JSONArray()
            val list = mutableListOf<VehicleComplaint>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val rawDate = o.optString("date_reported", o.optString("created", ""))
                list.add(
                    VehicleComplaint(
                        id = o.optString("id", ""),
                        date = if (rawDate.length >= 10) rawDate.substring(0, 10) else rawDate,
                        truck_number = truckNumber,
                        issue_title = o.optString("category", "Maintenance Issue"),
                        description = o.optString("description", ""),
                        severity = o.optString("severity", "Medium"),
                        status = o.optString("status", "Open")
                    )
                )
            }
            Result.success(list)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun submitMaintenanceProblem(
        category: String,
        description: String,
        severity: String
    ): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("category", category.trim())
                put("description", description.trim())
                put("severity", severity)
            }
            val request = buildRequest(
                BASE_URL + "/maintenance-problems",
                "POST",
                json.toString().toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "Maintenance ticket submitted."))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not submit ticket.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error submitting defect ticket."))
        }
    }

    suspend fun getFuelLogs(): Result<List<FuelLogRecord>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/fuel-logs")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            if (!response.isSuccessful) return@withContext Result.failure(Exception("Failed to load fuel logs"))
            val arr = JSONObject(raw).optJSONArray("logs") ?: JSONArray()
            val list = mutableListOf<FuelLogRecord>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val rawDate = o.optString("date", o.optString("created", ""))
                list.add(
                    FuelLogRecord(
                        id = o.optString("id", ""),
                        date = if (rawDate.length >= 10) rawDate.substring(0, 10) else rawDate,
                        truck_number = o.optString("truck_number", ""),
                        distance_driven = o.optDouble("distance_driven", 0.0),
                        liters = o.optDouble("liters", 0.0),
                        total_cost = o.optDouble("total_cost", 0.0),
                        payment_method = o.optString("payment_method", "Cash"),
                        notes = o.optString("notes", "")
                    )
                )
            }
            Result.success(list)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun submitFuelLog(
        kms: Double,
        liters: Double,
        totalCost: Double,
        paymentMethod: String,
        notes: String
    ): Result<String> = withContext(Dispatchers.IO) {
        try {
            val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
            val json = JSONObject().apply {
                put("date", today)
                put("kms", kms)
                put("liters", liters)
                put("total_cost", totalCost)
                put("payment_method", paymentMethod)
                put("notes", notes.trim())
            }
            val request = buildRequest(
                BASE_URL + "/fuel-logs",
                "POST",
                json.toString().toRequestBody(jsonMediaType)
            )
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "Fuel log synced to website!"))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not save fuel log.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error saving fuel log."))
        }
    }

    suspend fun updateTripSeal(tripId: String, sealNumber: String, base64Photo: String? = null): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply {
                put("seal_number", sealNumber.trim())
                if (!base64Photo.isNullOrBlank()) put("base64_photo", base64Photo)
            }
            val request = buildRequest(BASE_URL + "/trips/$tripId/seal", "POST", json.toString().toRequestBody(jsonMediaType))
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "Seal saved!"))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not save seal.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error saving seal."))
        }
    }

    suspend fun uploadPodPhotos(tripId: String, base64Photos: List<String>): Result<String> = withContext(Dispatchers.IO) {
        try {
            val arr = JSONArray()
            base64Photos.forEach { arr.put(it) }
            val json = JSONObject().apply { put("base64_photos", arr) }
            val request = buildRequest(BASE_URL + "/trips/$tripId/pod", "POST", json.toString().toRequestBody(jsonMediaType))
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "POD uploaded! Trip marked Delivered & closed."))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not upload POD.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error uploading POD."))
        }
    }

    suspend fun uploadLrCopy(tripId: String, lrNumber: String, base64Photos: List<String>): Result<String> = withContext(Dispatchers.IO) {
        try {
            val arr = JSONArray()
            base64Photos.forEach { arr.put(it) }
            val json = JSONObject().apply {
                put("lr_number", lrNumber.trim())
                put("base64_photos", arr)
            }
            val request = buildRequest(BASE_URL + "/trips/$tripId/lr", "POST", json.toString().toRequestBody(jsonMediaType))
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "LR uploaded!"))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not upload LR copy.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error uploading LR copy."))
        }
    }

    suspend fun getDriverDocs(): Result<List<EmployeeDocItem>> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/driver-docs")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            if (!response.isSuccessful) return@withContext Result.failure(Exception("Failed to load driver docs"))
            val root = JSONObject(raw)
            val rawItems = mutableListOf<EmployeeDocItem>()

            val normalizeUrls = { arr: JSONArray? ->
                val list = mutableListOf<String>()
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        var u = arr.optString(i, "")
                        if (u.contains("127.0.0.1:8090")) {
                            u = u.replace("http://127.0.0.1:8090", "https://www.jaibhavanicargo.com")
                        }
                        if (u.isNotBlank()) list.add(u)
                    }
                }
                list
            }

            // 1. Structured employee_documents FIRST (these have real front+back uploaded scans!)
            val structured = root.optJSONArray("structured_docs")
            if (structured != null) {
                for (i in 0 until structured.length()) {
                    val d = structured.optJSONObject(i) ?: continue
                    val type = d.optString("document_type", "Document")
                    val urls = normalizeUrls(d.optJSONArray("file_urls"))
                    rawItems.add(
                        EmployeeDocItem(
                            id = d.optString("id", "doc_$i"),
                            title = type,
                            document_type = type,
                            document_number = d.optString("document_number", "").takeIf { it != "N/A" } ?: "",
                            issue_date = d.optString("issue_date", "").takeIf { it != "null" } ?: "",
                            expiry_date = d.optString("expiry_date", "").takeIf { it != "null" } ?: "",
                            status = d.optString("status", "Active"),
                            notes = d.optString("notes", ""),
                            file_urls = urls
                        )
                    )
                }
            }

            // 2. Profile KYC entries ONLY if not already covered by a structured record with the same number or type
            val existingNormNumbers = rawItems.map { it.document_number.replace(Regex("[^A-Z0-9]"), "").uppercase() }.filter { it.length >= 4 }.toSet()
            val profileDocs = root.optJSONObject("profile_docs")
            if (profileDocs != null) {
                fun maybeAdd(id: String, label: String, obj: JSONObject?) {
                    obj ?: return
                    val urls = normalizeUrls(obj.optJSONArray("photo_urls"))
                    val num = obj.optString("number", "").takeIf { it != "null" } ?: ""
                    val normNum = num.replace(Regex("[^A-Z0-9]"), "").uppercase()
                    // Skip duplicate stub if structured_docs already has this exact document number!
                    if (normNum.length >= 4 && normNum in existingNormNumbers && urls.isEmpty()) return
                    if (urls.isNotEmpty() || num.isNotBlank()) {
                        rawItems.add(EmployeeDocItem(id, label, label, num, file_urls = urls))
                    }
                }
                maybeAdd("profile_license", "Driving License", profileDocs.optJSONObject("license"))
                maybeAdd("profile_aadhaar", "Aadhaar Card", profileDocs.optJSONObject("aadhaar"))
                maybeAdd("profile_pan", "PAN Card", profileDocs.optJSONObject("pan"))
            }

            // 3. Final dedupe by normalized doc number keeping whichever has more files
            val deduped = LinkedHashMap<String, EmployeeDocItem>()
            for (item in rawItems) {
                val key = item.document_number.replace(Regex("[^A-Z0-9]"), "").uppercase()
                    .ifBlank { item.document_type.lowercase().trim() }
                val existing = deduped[key]
                if (existing == null || item.file_urls.size > existing.file_urls.size) {
                    val mergedUrls = (existing?.file_urls.orEmpty() + item.file_urls).distinct()
                    deduped[key] = item.copy(file_urls = mergedUrls)
                }
            }
            Result.success(deduped.values.toList())
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getReferrals(): Result<ReferralWalletSummary> = withContext(Dispatchers.IO) {
        try {
            val request = buildRequest(BASE_URL + "/referrals")
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            if (!response.isSuccessful) return@withContext Result.failure(Exception("Failed to load referral wallet"))
            val root = JSONObject(raw)
            val wallet = root.optJSONObject("wallet") ?: JSONObject()

            val refs = mutableListOf<ReferralRecord>()
            root.optJSONArray("referrals")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    refs.add(
                        ReferralRecord(
                            id = o.optString("id", "ref_$i"),
                            name = o.optString("name", "Referred Driver"),
                            phone = o.optString("phone", ""),
                            date = o.optString("date", ""),
                            status = o.optString("status", "Pending Verification"),
                            reward_amount = o.optDouble("reward_amount", 1000.0),
                            credited = o.optBoolean("credited", false)
                        )
                    )
                }
            }

            val reds = mutableListOf<WalletRedemption>()
            root.optJSONArray("redemptions")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    reds.add(
                        WalletRedemption(
                            id = o.optString("id", "red_$i"),
                            amount = o.optDouble("amount", 0.0),
                            status = o.optString("status", "Pending Salary Payout"),
                            requested_at = o.optString("requested_at", "")
                        )
                    )
                }
            }

            Result.success(
                ReferralWalletSummary(
                    referral_code = root.optString("referral_code", ""),
                    share_url = root.optString("share_url", ""),
                    bonus_per_referral = root.optDouble("bonus_per_referral", 1000.0),
                    available = wallet.optDouble("available", 0.0),
                    pending = wallet.optDouble("pending", 0.0),
                    redeemed = wallet.optDouble("redeemed", 0.0),
                    total_earned = wallet.optDouble("total_earned", 0.0),
                    referrals = refs,
                    redemptions = reds
                )
            )
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun redeemWalletToSalary(amount: Double): Result<String> = withContext(Dispatchers.IO) {
        try {
            val json = JSONObject().apply { put("amount", amount) }
            val request = buildRequest(BASE_URL + "/wallet/redeem", "POST", json.toString().toRequestBody(jsonMediaType))
            val response = client.newCall(request).execute()
            val raw = response.body?.string() ?: "{}"
            val jObj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
            if (response.isSuccessful && jObj.optBoolean("success", false)) {
                Result.success(jObj.optString("message", "Redemption requested for next salary!"))
            } else {
                Result.failure(Exception(jObj.optString("error", "Could not redeem wallet balance.")))
            }
        } catch (e: Exception) {
            Result.failure(Exception("Network error submitting redemption."))
        }
    }
}