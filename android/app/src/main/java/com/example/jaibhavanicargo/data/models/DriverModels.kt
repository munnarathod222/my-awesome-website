package com.example.jaibhavanicargo.data.models

import kotlinx.serialization.Serializable

@Serializable
data class DriverProfile(
    val id: String = "",
    val name: String = "",
    val contact: String = "",
    val position: String = "Heavy Commercial Driver",
    val active_status: String = "active",
    val assigned_truck: String = "",
    val license_number: String = "",
    val aadhaar_masked: String = "",
    val avatar_url: String = ""
)

@Serializable
data class AssignedTruck(
    val id: String = "",
    val truck_number: String = "",
    val make: String = "",
    val model: String = "",
    val truck_size: String = "",
    val truck_axle: String = "",
    val tyre_count: Int = 0,
    val status: String = "",
    val current_fastag_balance: Double = 0.0,
    val fastag_id: String = "",
    val last_recharge_amount: Double = 0.0,
    val last_recharge_date: String = "",
    val ownership_type: String = "",
    val battery_warranty_details: String = "",
    val payload_capacity: String = "",
    val fuel_tank_capacity: String = "",
    val body_type: String = ""
)

@Serializable
data class TruckDocumentItem(
    val id: String = "",
    val document_type: String = "",
    val document_name: String = "",
    val document_number: String = "",
    val issue_date: String? = null,
    val expiry_date: String? = null,
    val status: String = "Active",
    val notes: String = "",
    val file_urls: List<String> = emptyList()
)

@Serializable
data class TripStop(
    val sequence: Int = 1,
    val village_name: String = "",
    val stop_name: String = "",
    val map_link: String = "",
    val contact_phone: String = "",
    val type: String = "dock",
    val status: String = "Pending",
    val arrival_time: String? = null,
    val departure_time: String? = null
)

@Serializable
data class TripDetail(
    val id: String = "",
    val trip_id: String = "",
    val lr_number: String = "",
    val shipment_number: String = "",
    val seal_number: String = "",
    val pickup_time: String = "",
    val target_eta: String = "",
    val loading_hours: String = "09:00 - 19:00",
    val delivery_hours: String = "09:00 - 19:00",
    val date: String = "",
    val route: String = "",
    val truck_number: String = "",
    val kms: Double = 0.0,
    val mileage: Double = 0.0,
    val revenue: Double = 0.0,
    val status: String = "Assigned",
    val pickup_address: String = "",
    val destination_address: String = "",
    val pickup_lat: Double? = null,
    val pickup_lng: Double? = null,
    val destination_lat: Double? = null,
    val destination_lng: Double? = null,
    val reporting_time: String = "",
    val reporting_timestamp_epoch: Long = 0L,
    val load_type: String = "",
    val load_weight: String = "",
    val client_name: String = "",
    val supervisor_name: String = "",
    val supervisor_role: String = "",
    val supervisor_phone: String = "",
    val google_map_link: String = "",
    val start_location_map_link: String = "",
    val end_location_map_link: String = "",
    val pod_uploaded: Boolean = false,
    val pod_urls: List<String> = emptyList(),
    val receiver_name: String = "",
    val receiver_signature: String = "",
    val special_instructions: String = "",
    val stops: List<TripStop> = emptyList()
)

@Serializable
data class AdvanceRecord(
    val id: String,
    val date: String,
    val amount: Double,
    val reason: String,
    val status: String
)

@Serializable
data class FuelLogRecord(
    val id: String = "",
    val date: String = "",
    val truck_number: String = "",
    val distance_driven: Double = 0.0,
    val liters: Double = 0.0,
    val total_cost: Double = 0.0,
    val payment_method: String = "Cash",
    val notes: String = "",
    val source: String = "fuel_tracker"
)

@Serializable
data class EmployeeDocItem(
    val id: String = "",
    val title: String = "",
    val document_type: String = "",
    val document_number: String = "",
    val issue_date: String = "",
    val expiry_date: String = "",
    val status: String = "Active",
    val notes: String = "",
    val file_urls: List<String> = emptyList()
)

@Serializable
data class VehicleInspectionItem(
    val key: String,
    val title: String,
    val category: String,
    var isPassed: Boolean = true
)

@Serializable
data class VehicleComplaint(
    val id: String,
    val date: String,
    val truck_number: String,
    val issue_title: String,
    val description: String,
    val severity: String,
    val status: String
)

@Serializable
data class AppNotification(
    val id: String,
    val title: String,
    val message: String,
    val timeAgo: String,
    val category: String,
    val isUnread: Boolean = true
)

@Serializable
data class ScheduleDay(
    val dateStr: String,
    val dayName: String,
    val tripId: String?,
    val route: String?,
    val reportingTime: String?,
    val status: String,
    val kms: Double = 0.0,
    val truckNumber: String = "",
    val clientName: String = "",
    val rawTrip: TripDetail? = null
)

@Serializable
data class SalaryProjection(
    val base_pay: Double = 0.0,
    val extra_trips_pay: Double = 0.0,
    val gross_projected: Double = 0.0,
    val advances_deducted: Double = 0.0,
    val net_payable: Double = 0.0,
    val cycle_start_day: Int = 1,
    val cycle_end_day: Int = 30,
    val pay_day: Int = 10,
    val cycle_label: String = "",
    val payroll_synced: Boolean = false
)

@Serializable
data class DashboardMetrics(
    val completed_trips_count: Int = 0,
    val avatar_url: String = "",
    val salary_projection: SalaryProjection = SalaryProjection(),
    val assigned_truck: AssignedTruck? = null,
    val active_trip: TripDetail? = null,
    val badges: List<String> = emptyList()
)

@Serializable
data class SupervisorContact(
    val id: String = "",
    val name: String = "",
    val phone: String = "",
    val role: String = "",
    val whatsapp_link: String? = null
)

@Serializable
data class LocationTelemetry(
    val latitude: Double,
    val longitude: Double,
    val speed: Float = 0f,
    val heading: Float = 0f,
    val accuracy: Float = 0f,
    val battery: Int = 100,
    val recorded_at: String = "",
    val trip_id: String = ""
)

@Serializable
data class ReferralRecord(
    val id: String = "",
    val name: String = "",
    val phone: String = "",
    val date: String = "",
    val status: String = "Pending Verification",
    val reward_amount: Double = 1000.0,
    val credited: Boolean = false
)

@Serializable
data class WalletRedemption(
    val id: String = "",
    val amount: Double = 0.0,
    val status: String = "Pending Salary Payout",
    val requested_at: String = ""
)

@Serializable
data class ReferralWalletSummary(
    val referral_code: String = "",
    val share_url: String = "",
    val bonus_per_referral: Double = 1000.0,
    val available: Double = 0.0,
    val pending: Double = 0.0,
    val redeemed: Double = 0.0,
    val total_earned: Double = 0.0,
    val referrals: List<ReferralRecord> = emptyList(),
    val redemptions: List<WalletRedemption> = emptyList()
)
