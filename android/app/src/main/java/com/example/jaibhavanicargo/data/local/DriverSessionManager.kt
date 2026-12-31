package com.example.jaibhavanicargo.data.local

import android.content.Context
import android.content.SharedPreferences
import com.example.jaibhavanicargo.data.models.DriverProfile
import com.example.jaibhavanicargo.data.models.TripDetail
import org.json.JSONObject

class DriverSessionManager(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("jb_driver_session_v2", Context.MODE_PRIVATE)

    companion object {
        private const val KEY_IS_LOGGED_IN = "is_logged_in"
        private const val KEY_AUTH_TOKEN = "auth_token"
        private const val KEY_PIN_IS_DEFAULT = "pin_is_default"
        private const val KEY_APP_LANGUAGE = "app_language"
        private const val KEY_DRIVER_ID = "driver_id"
        private const val KEY_DRIVER_NAME = "driver_name"
        private const val KEY_DRIVER_CONTACT = "driver_contact"
        private const val KEY_DRIVER_POSITION = "driver_position"
        private const val KEY_ASSIGNED_TRUCK = "assigned_truck"
        private const val KEY_AVATAR_URL = "avatar_url"
        private const val KEY_LICENSE_NUMBER = "license_number"
        private const val KEY_CACHED_ACTIVE_TRIP = "cached_active_trip"
        private const val KEY_LAST_NOTIFIED_TRIP_ID = "last_notified_trip_id"
        private const val KEY_DUTY_STATUS = "duty_status"
    }

    fun getLastNotifiedTripId(): String = prefs.getString(KEY_LAST_NOTIFIED_TRIP_ID, "") ?: ""

    fun setLastNotifiedTripId(tripId: String) {
        prefs.edit().putString(KEY_LAST_NOTIFIED_TRIP_ID, tripId).apply()
    }

    fun saveSession(driver: DriverProfile, token: String = "", pinIsDefault: Boolean = false) {
        prefs.edit().apply {
            putBoolean(KEY_IS_LOGGED_IN, true)
            if (token.isNotBlank()) putString(KEY_AUTH_TOKEN, token)
            putBoolean(KEY_PIN_IS_DEFAULT, pinIsDefault)
            putString(KEY_DRIVER_ID, driver.id)
            putString(KEY_DRIVER_NAME, driver.name)
            putString(KEY_DRIVER_CONTACT, driver.contact)
            putString(KEY_DRIVER_POSITION, driver.position)
            putString(KEY_ASSIGNED_TRUCK, driver.assigned_truck)
            putString(KEY_AVATAR_URL, driver.avatar_url)
            putString(KEY_LICENSE_NUMBER, driver.license_number)
            apply()
        }
    }

    fun updateAvatarUrl(url: String) {
        if (url.isNotBlank()) prefs.edit().putString(KEY_AVATAR_URL, url).apply()
    }

    fun getAuthToken(): String = prefs.getString(KEY_AUTH_TOKEN, "") ?: ""

    fun isPinDefault(): Boolean = prefs.getBoolean(KEY_PIN_IS_DEFAULT, false)

    fun setPinIsDefault(value: Boolean) {
        prefs.edit().putBoolean(KEY_PIN_IS_DEFAULT, value).apply()
    }

    fun setLanguage(language: AppLanguage) {
        prefs.edit().putString(KEY_APP_LANGUAGE, language.code).apply()
    }

    fun getLanguage(): AppLanguage =
        AppLanguage.fromCode(prefs.getString(KEY_APP_LANGUAGE, AppLanguage.ENGLISH.code))

    fun isLoggedIn(): Boolean =
        prefs.getBoolean(KEY_IS_LOGGED_IN, false) && getDriverProfile().id.isNotBlank()

    fun getDriverProfile(): DriverProfile {
        return DriverProfile(
            id = prefs.getString(KEY_DRIVER_ID, "") ?: "",
            name = prefs.getString(KEY_DRIVER_NAME, "") ?: "",
            contact = prefs.getString(KEY_DRIVER_CONTACT, "") ?: "",
            position = prefs.getString(KEY_DRIVER_POSITION, "Heavy Commercial Driver") ?: "Heavy Commercial Driver",
            assigned_truck = prefs.getString(KEY_ASSIGNED_TRUCK, "") ?: "",
            license_number = prefs.getString(KEY_LICENSE_NUMBER, "") ?: "",
            avatar_url = prefs.getString(KEY_AVATAR_URL, "") ?: ""
        )
    }

    // Kept for compatibility with any legacy callers; Online/Offline toggle is not used in UI
    fun setDutyStatus(status: String) {
        prefs.edit().putString(KEY_DUTY_STATUS, status).apply()
    }

    fun getDutyStatus(): String = prefs.getString(KEY_DUTY_STATUS, "Active") ?: "Active"

    fun cacheActiveTrip(trip: TripDetail?) {
        if (trip == null) {
            prefs.edit().remove(KEY_CACHED_ACTIVE_TRIP).apply()
            return
        }
        val json = JSONObject().apply {
            put("id", trip.id)
            put("trip_id", trip.trip_id)
            put("date", trip.date)
            put("route", trip.route)
            put("truck_number", trip.truck_number)
            put("kms", trip.kms)
            put("mileage", trip.mileage)
            put("revenue", trip.revenue)
            put("status", trip.status)
            put("pickup_address", trip.pickup_address)
            put("destination_address", trip.destination_address)
            if (trip.pickup_lat != null) put("pickup_lat", trip.pickup_lat)
            if (trip.pickup_lng != null) put("pickup_lng", trip.pickup_lng)
            if (trip.destination_lat != null) put("destination_lat", trip.destination_lat)
            if (trip.destination_lng != null) put("destination_lng", trip.destination_lng)
            put("reporting_time", trip.reporting_time)
            put("load_type", trip.load_type)
            put("load_weight", trip.load_weight)
            put("client_name", trip.client_name)
            put("supervisor_name", trip.supervisor_name)
            put("supervisor_phone", trip.supervisor_phone)
            put("google_map_link", trip.google_map_link)
            put("special_instructions", trip.special_instructions)
            put("pod_uploaded", trip.pod_uploaded)
        }
        prefs.edit().putString(KEY_CACHED_ACTIVE_TRIP, json.toString()).apply()
    }

    fun getCachedActiveTrip(): TripDetail? {
        val raw = prefs.getString(KEY_CACHED_ACTIVE_TRIP, null) ?: return null
        return try {
            val j = JSONObject(raw)
            TripDetail(
                id = j.optString("id", ""),
                trip_id = j.optString("trip_id", ""),
                date = j.optString("date", ""),
                route = j.optString("route", ""),
                truck_number = j.optString("truck_number", ""),
                kms = j.optDouble("kms", 0.0),
                mileage = j.optDouble("mileage", 0.0),
                revenue = j.optDouble("revenue", 0.0),
                status = j.optString("status", "Assigned"),
                pickup_address = j.optString("pickup_address", ""),
                destination_address = j.optString("destination_address", ""),
                pickup_lat = if (j.has("pickup_lat")) j.optDouble("pickup_lat") else null,
                pickup_lng = if (j.has("pickup_lng")) j.optDouble("pickup_lng") else null,
                destination_lat = if (j.has("destination_lat")) j.optDouble("destination_lat") else null,
                destination_lng = if (j.has("destination_lng")) j.optDouble("destination_lng") else null,
                reporting_time = j.optString("reporting_time", ""),
                load_type = j.optString("load_type", "General Freight"),
                load_weight = j.optString("load_weight", ""),
                client_name = j.optString("client_name", ""),
                supervisor_name = j.optString("supervisor_name", "Fleet Dispatch Desk"),
                supervisor_phone = j.optString("supervisor_phone", ""),
                google_map_link = j.optString("google_map_link", ""),
                special_instructions = j.optString("special_instructions", ""),
                pod_uploaded = j.optBoolean("pod_uploaded", false)
            )
        } catch (e: Exception) {
            null
        }
    }

    fun clearSession() {
        val preservedLang = prefs.getString(KEY_APP_LANGUAGE, AppLanguage.ENGLISH.code)
        prefs.edit().clear().putString(KEY_APP_LANGUAGE, preservedLang).apply()
    }
}
