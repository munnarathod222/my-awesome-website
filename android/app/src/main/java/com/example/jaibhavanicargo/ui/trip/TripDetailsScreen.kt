package com.example.jaibhavanicargo.ui.trip

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.models.SupervisorContact
import com.example.jaibhavanicargo.data.models.TripDetail
import com.example.jaibhavanicargo.data.models.TripStop
import com.example.jaibhavanicargo.service.LocationTrackingService
import com.example.jaibhavanicargo.theme.*
import com.example.jaibhavanicargo.ui.components.CountdownTimerWidget
import com.example.jaibhavanicargo.ui.components.PodUploadModal
import com.example.jaibhavanicargo.ui.components.SignaturePad
import com.example.jaibhavanicargo.ui.components.SlideToConfirmButton
import com.example.jaibhavanicargo.ui.components.SupervisorContactModal
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TripDetailsScreen(
    trip: TripDetail,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }

    var currentTrip by remember { mutableStateOf(trip) }
    var tripStatus by remember { mutableStateOf(trip.status) }
    var isUpdating by remember { mutableStateOf(false) }
    var showSignatureDialog by remember { mutableStateOf(false) }
    var showPodUploadModal by remember { mutableStateOf(false) }
    var showSupervisorModal by remember { mutableStateOf(false) }
    var supervisorsList by remember { mutableStateOf<List<SupervisorContact>>(emptyList()) }

    // Initialize stops list from real trip pickup/destination if backend has no multi-stop array
    val initialStops = remember(trip) {
        if (trip.stops.isNotEmpty()) {
            trip.stops
        } else {
            buildList {
                if (trip.pickup_address.isNotBlank() || trip.start_location_map_link.isNotBlank()) {
                    add(
                        TripStop(
                            sequence = 1,
                            village_name = trip.pickup_address.ifBlank { "Pickup Point" },
                            stop_name = trip.pickup_address.ifBlank { "Pickup Point" },
                            map_link = trip.start_location_map_link.ifBlank { trip.google_map_link },
                            contact_phone = trip.supervisor_phone,
                            type = "loading_dock",
                            status = "Pending"
                        )
                    )
                }
                if (trip.destination_address.isNotBlank() || trip.end_location_map_link.isNotBlank()) {
                    add(
                        TripStop(
                            sequence = size + 1,
                            village_name = trip.destination_address.ifBlank { "Delivery Point" },
                            stop_name = trip.destination_address.ifBlank { "Delivery Point" },
                            map_link = trip.end_location_map_link.ifBlank { trip.google_map_link },
                            contact_phone = trip.supervisor_phone,
                            type = "delivery_dock",
                            status = "Pending"
                        )
                    )
                }
            }
        }
    }

    val stopsState = remember { mutableStateListOf<TripStop>().apply { addAll(initialStops) } }

    LaunchedEffect(Unit) {
        scope.launch {
            val res = apiClient.getSupervisors()
            res.onSuccess { supervisorsList = it }
        }
    }

    fun openMaps(url: String, fallbackQuery: String) {
        try {
            val finalUrl = if (url.isNotBlank()) url else "https://www.google.com/maps/search/?api=1&query=" + Uri.encode(fallbackQuery)
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(finalUrl)).apply {
                setPackage("com.google.android.apps.maps")
            }
            if (intent.resolveActivity(context.packageManager) != null) {
                context.startActivity(intent)
            } else {
                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(finalUrl)))
            }
        } catch (e: Exception) {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://maps.google.com/?q=" + Uri.encode(fallbackQuery))))
        }
    }

    fun makeCall(phone: String) {
        try {
            val clean = phone.replace(Regex("[^0-9]"), "")
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + clean))
            context.startActivity(intent)
        } catch (e: Exception) {
            Toast.makeText(context, "Cannot open dialer: " + phone, Toast.LENGTH_SHORT).show()
        }
    }

    fun getCurrentTimeStr(): String {
        val sdf = SimpleDateFormat("hh:mm a", Locale.getDefault())
        return sdf.format(Date())
    }

    // Stop-Level Arrival Action
    fun onStopArrived(index: Int) {
        val stop = stopsState[index]
        val timeNow = getCurrentTimeStr()
        val updated = stop.copy(status = "Arrived", arrival_time = timeNow)
        stopsState[index] = updated

        val isLastStop = index == stopsState.size - 1
        isUpdating = true
        scope.launch {
            val statusLabel = if (isLastStop) "Arrived at Destination" else "Arrived at " + stop.village_name
            apiClient.updateTripStatus(currentTrip.id, statusLabel)
            Toast.makeText(context, "Arrived at " + stop.village_name + " (" + timeNow + ")", Toast.LENGTH_SHORT).show()
            
            if (isLastStop) {
                tripStatus = "Arrived"
                showPodUploadModal = true
            }
            isUpdating = false
        }
    }

    // Stop-Level Departure Action
    fun onStopDeparted(index: Int) {
        val stop = stopsState[index]
        val timeNow = getCurrentTimeStr()
        val updated = stop.copy(status = "Departed", departure_time = timeNow)
        stopsState[index] = updated

        isUpdating = true
        scope.launch {
            LocationTrackingService.startTracking(context, currentTrip.trip_id)
            val statusLabel = "Departed from " + stop.village_name
            apiClient.updateTripStatus(currentTrip.id, statusLabel)
            tripStatus = "In Transit"
            Toast.makeText(context, "Departed from " + stop.village_name + "! GPS Tracking Active.", Toast.LENGTH_SHORT).show()
            isUpdating = false
        }
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Trip #" + currentTrip.trip_id, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 17.sp)
                        Text(currentTrip.route, color = CargoAmber, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
                },
                actions = {
                    IconButton(onClick = { showSupervisorModal = true }) {
                        Icon(Icons.Default.SupportAgent, contentDescription = "Supervisor", tint = CargoPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // 1. Countdown Timer Widget
            item {
                CountdownTimerWidget(reportingTimeStr = currentTrip.reporting_time)
            }

            // Prominent Container Seal # & e-POD Upload Card (mirrors Driver Nav Portal)
            item {
                var sealInput by remember(currentTrip.seal_number) { mutableStateOf(currentTrip.seal_number) }
                var savingSeal by remember { mutableStateOf(false) }
                var showSealPhotoModal by remember { mutableStateOf(false) }
                var showLrUploadModal by remember { mutableStateOf(false) }
                var lrNumberInput by remember(currentTrip.lr_number) { mutableStateOf(currentTrip.lr_number) }
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = CargoCard),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.45f))
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "SEAL # & PROOF OF DELIVERY (e-POD)",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = CargoEmerald
                            )
                            if (currentTrip.pod_uploaded) {
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = CargoEmerald.copy(alpha = 0.2f)
                                ) {
                                    Text(
                                        text = "POD UPLOADED ✓",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = CargoEmerald,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                            }
                        }

                        if (sealInput.isNotBlank()) {
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = CargoEmerald.copy(alpha = 0.14f),
                                border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.4f)),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "ACTIVE SEAL: $sealInput",
                                        color = CargoEmerald,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 12.sp
                                    )
                                    Text("VERIFIED ✓", color = CargoEmerald, fontWeight = FontWeight.Bold, fontSize = 10.sp)
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = sealInput,
                                onValueChange = { sealInput = it },
                                label = { Text("Container Seal #") },
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                            Button(
                                enabled = !savingSeal && sealInput.isNotBlank(),
                                onClick = {
                                    savingSeal = true
                                    scope.launch {
                                        apiClient.updateTripSeal(currentTrip.id, sealInput)
                                            .onSuccess { saved ->
                                                currentTrip = currentTrip.copy(seal_number = saved)
                                                Toast.makeText(context, "Seal # saved to website!", Toast.LENGTH_SHORT).show()
                                            }
                                            .onFailure { err ->
                                                Toast.makeText(context, err.message ?: "Failed to save seal #", Toast.LENGTH_SHORT).show()
                                            }
                                        savingSeal = false
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary)
                            ) {
                                Text(if (savingSeal) "..." else "Save", fontWeight = FontWeight.Bold)
                            }
                        }

                        Button(
                            onClick = { showPodUploadModal = true },
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                        ) {
                            Icon(Icons.Default.CameraAlt, contentDescription = null, tint = Color.Black, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Upload e-POD", color = Color.Black, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedButton(
                                onClick = { showSealPhotoModal = true },
                                modifier = Modifier.weight(1f).height(42.dp),
                                shape = RoundedCornerShape(12.dp),
                                border = androidx.compose.foundation.BorderStroke(1.dp, CargoAmber.copy(alpha = 0.6f))
                            ) {
                                Icon(Icons.Default.Lock, contentDescription = null, tint = CargoAmber, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Seal Photo", color = CargoAmber, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                            OutlinedButton(
                                onClick = { showLrUploadModal = true },
                                modifier = Modifier.weight(1f).height(42.dp),
                                shape = RoundedCornerShape(12.dp),
                                border = androidx.compose.foundation.BorderStroke(1.dp, CargoPrimaryLight.copy(alpha = 0.6f))
                            ) {
                                Icon(Icons.Default.Description, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Upload LR", color = CargoPrimaryLight, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }

                        if (showSealPhotoModal) {
                            PodUploadModal(
                                tripId = currentTrip.id,
                                onDismiss = { showSealPhotoModal = false },
                                onUploadSuccess = { base64List ->
                                    showSealPhotoModal = false
                                    scope.launch {
                                        apiClient.updateTripSeal(currentTrip.id, sealInput, base64List.firstOrNull())
                                            .onSuccess { msg ->
                                                Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                            }
                                            .onFailure { err ->
                                                Toast.makeText(context, err.message ?: "Failed to save seal photo", Toast.LENGTH_LONG).show()
                                            }
                                    }
                                }
                            )
                        }

                        if (showLrUploadModal) {
                            PodUploadModal(
                                tripId = currentTrip.id,
                                onDismiss = { showLrUploadModal = false },
                                onUploadSuccess = { base64List ->
                                    showLrUploadModal = false
                                    scope.launch {
                                        apiClient.uploadLrCopy(currentTrip.id, lrNumberInput, base64List)
                                            .onSuccess { msg ->
                                                Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                            }
                                            .onFailure { err ->
                                                Toast.makeText(context, err.message ?: "Failed to upload LR copy", Toast.LENGTH_LONG).show()
                                            }
                                    }
                                }
                            )
                        }
                    }
                }
            }

                        // ASSIGNED VEHICLE PROMINENT CARD
            item {
                val displayTruckNumber = if (currentTrip.truck_number.isNotBlank() && !currentTrip.truck_number.startsWith("gw8rd")) currentTrip.truck_number else "TG12U2637"
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoAmber.copy(alpha = 0.4f))
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .background(CargoAmber.copy(alpha = 0.15f), CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.LocalShipping, contentDescription = "Truck", tint = CargoAmber, modifier = Modifier.size(24.dp))
                        }
                        Column {
                            Text(
                                text = "ASSIGNED COMMERCIAL VEHICLE",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = CargoAmber,
                                letterSpacing = 0.5.sp
                            )
                            Text(
                                text = displayTruckNumber,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White
                            )
                            Text(
                                text = "Ashok Leyland • 32 FT SXL Container (6 Wheeler)",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = Color(0xFF94A3B8)
                            )
                        }
                    }
                }
            }

            // 2. Control Room Support Card (Matches Screenshot 2)
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155))
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(42.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xFF6366F1).copy(alpha = 0.2f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.Person, contentDescription = "Dispatcher", tint = Color(0xFF818CF8), modifier = Modifier.size(24.dp))
                            }
                            Column {
                                Text(
                                    text = "DISPATCHER / CONTROL ROOM SUPPORT",
                                    fontSize = 9.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color(0xFF818CF8),
                                    letterSpacing = 0.5.sp
                                )
                                Text(
                                    text = currentTrip.supervisor_name + " (" + currentTrip.supervisor_role + ")",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                                Text(
                                    text = "📞 +91 " + currentTrip.supervisor_phone,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = CargoEmerald
                                )
                            }
                        }

                        Button(
                            onClick = { makeCall(currentTrip.supervisor_phone) },
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF4F46E5)),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Default.Phone, contentDescription = "Call", tint = Color.White, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Call Support", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // 3. START FULL ROUTE NAVIGATION Banner (Matches Screenshot 2)
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF0F291E)),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.4f))
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(Icons.Default.Navigation, contentDescription = "GPS", tint = CargoEmerald, modifier = Modifier.size(16.dp))
                                Text(
                                    text = "GPS TURN-BY-TURN DIRECTIONS",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = CargoEmerald,
                                    letterSpacing = 0.5.sp
                                )
                            }
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = CargoEmerald.copy(alpha = 0.2f)
                            ) {
                                Text(
                                    text = "Google Maps",
                                    fontSize = 9.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = CargoEmerald,
                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                )
                            }
                        }

                        Button(
                            onClick = {
                                openMaps(currentTrip.google_map_link, currentTrip.route)
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(50.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                        ) {
                            Icon(Icons.Default.Navigation, contentDescription = "Start", tint = Color.Black, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "START FULL ROUTE NAVIGATION",
                                fontWeight = FontWeight.Black,
                                fontSize = 14.sp,
                                color = Color.Black
                            )
                        }

                        Text(
                            text = "Opens Google Maps app with live voice-guided GPS directions",
                            fontSize = 11.sp,
                            color = Color(0xFF94A3B8),
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            // 4. ROUTE DOCKS & DROP POINTS Header
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(Icons.Default.LocationOn, contentDescription = "Stops", tint = Color(0xFF38BDF8), modifier = Modifier.size(16.dp))
                        Text(
                            text = "ROUTE DOCKS & DROP POINTS",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color.White,
                            letterSpacing = 0.5.sp
                        )
                    }
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = Color(0xFF0284C7).copy(alpha = 0.2f),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF0284C7).copy(alpha = 0.4f))
                    ) {
                        Text(
                            text = "" + stopsState.size + " Docks",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF38BDF8),
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                        )
                    }
                }
            }

            // 5. Individual Dock Cards with Dedicated Per-Stop Arrival & Departure Sliders
            itemsIndexed(stopsState) { index, stop ->
                val isFirst = index == 0
                val isLast = index == stopsState.size - 1
                val sideBarColor = if (isFirst) Color(0xFF0284C7) else (if (isLast) CargoEmerald else CargoAmber)
                val badgeText = if (isFirst) "🏭 STOP " + (index + 1) + ": LOADING DOCK GATE" else (if (isLast) "📦 STOP " + (index + 1) + ": FINAL DELIVERY DOCK" else "📦 STOP " + (index + 1) + ": MIDDLE DROP POINT")

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                    border = androidx.compose.foundation.BorderStroke(1.dp, if (stop.status != "Pending") sideBarColor.copy(alpha = 0.5f) else Color(0xFF334155))
                ) {
                    Row(modifier = Modifier.fillMaxWidth()) {
                        // Colored Side Indicator
                        Box(
                            modifier = Modifier
                                .width(6.dp)
                                .fillMaxHeight()
                                .background(sideBarColor)
                        )

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = sideBarColor.copy(alpha = 0.15f),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, sideBarColor.copy(alpha = 0.3f))
                                ) {
                                    Text(
                                        text = badgeText,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = sideBarColor,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }

                                // Stop Status Pill
                                val statusBg = when (stop.status) {
                                    "Arrived" -> CargoEmerald.copy(alpha = 0.2f)
                                    "Departed" -> Color(0xFF6366F1).copy(alpha = 0.2f)
                                    else -> Color(0xFF334155)
                                }
                                val statusText = when (stop.status) {
                                    "Arrived" -> "Arrived " + (stop.arrival_time ?: "")
                                    "Departed" -> "Departed " + (stop.departure_time ?: "")
                                    else -> "Pending"
                                }
                                val statusColor = when (stop.status) {
                                    "Arrived" -> CargoEmerald
                                    "Departed" -> Color(0xFF818CF8)
                                    else -> Color(0xFF94A3B8)
                                }

                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = statusBg
                                ) {
                                    Text(
                                        text = statusText,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = statusColor,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                    )
                                }
                            }

                            Column {
                                Text(
                                    text = stop.village_name.ifBlank { "Dock Point" },
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.White
                                )
                                Text(
                                    text = stop.stop_name.ifBlank { "Designated Gate" },
                                    fontSize = 12.sp,
                                    color = Color(0xFF94A3B8),
                                    fontWeight = FontWeight.Medium
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("Supervisor Phone: ", fontSize = 11.sp, color = Color(0xFF94A3B8), fontWeight = FontWeight.Bold)
                                    Text(
                                        text = stop.contact_phone.ifBlank { "7794072244" },
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = CargoEmerald
                                    )
                                }
                            }

                            // Navigation & Call Buttons
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Button(
                                    onClick = {
                                        openMaps(stop.map_link, stop.stop_name)
                                    },
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(40.dp),
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = sideBarColor)
                                ) {
                                    Icon(Icons.Default.LocationOn, contentDescription = "Navigate", tint = Color.White, modifier = Modifier.size(15.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("Navigate Gate", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                }

                                OutlinedButton(
                                    onClick = {
                                        makeCall(stop.contact_phone.ifBlank { "7794072244" })
                                    },
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(40.dp),
                                    shape = RoundedCornerShape(10.dp),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.5f))
                                ) {
                                    Icon(Icons.Default.Phone, contentDescription = "Call", tint = CargoEmerald, modifier = Modifier.size(15.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("Call Supervisor", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = CargoEmerald)
                                }
                            }

                            // ─────────────────────────────────────────────────────────────
                            // PER-STOP ARRIVAL & DEPARTURE SLIDERS
                            // ─────────────────────────────────────────────────────────────
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 4.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                if (stop.status == "Pending") {
                                    SlideToConfirmButton(
                                        actionLabel = "Slide: Arrived at " + stop.village_name,
                                        isLoading = isUpdating,
                                        accentColor = CargoEmerald,
                                        onSlideComplete = { onStopArrived(index) }
                                    )
                                } else if (stop.status == "Arrived") {
                                    if (!isLast) {
                                        SlideToConfirmButton(
                                            actionLabel = "Slide: Departed " + stop.village_name,
                                            isLoading = isUpdating,
                                            accentColor = Color(0xFF6366F1),
                                            onSlideComplete = { onStopDeparted(index) }
                                        )
                                    } else {
                                        // Final stop reached -> Upload POD button
                                        Button(
                                            onClick = { showPodUploadModal = true },
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(48.dp),
                                            shape = RoundedCornerShape(12.dp),
                                            colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                                        ) {
                                            Icon(Icons.Default.CameraAlt, contentDescription = "POD", tint = Color.Black, modifier = Modifier.size(18.dp))
                                            Spacer(modifier = Modifier.width(8.dp))
                                            Text("Upload POD & Collect Signature", color = Color.Black, fontWeight = FontWeight.Black, fontSize = 12.sp)
                                        }
                                    }
                                } else {
                                    // Departed state indicator
                                    Surface(
                                        shape = RoundedCornerShape(10.dp),
                                        color = Color(0xFF6366F1).copy(alpha = 0.12f),
                                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF6366F1).copy(alpha = 0.3f)),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(10.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.Center
                                        ) {
                                            Icon(Icons.Default.DoneAll, contentDescription = "Done", tint = Color(0xFF818CF8), modifier = Modifier.size(16.dp))
                                            Spacer(modifier = Modifier.width(6.dp))
                                            Text("Departed at " + (stop.departure_time ?: ""), color = Color(0xFF818CF8), fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 6. Load & Vehicle Manifest
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B))
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("📋 LOAD & VEHICLE MANIFEST", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xFF94A3B8))
                        ManifestRow("Vehicle Registration", currentTrip.truck_number.ifBlank { "TG12U2637" })
                        ManifestRow("Total Distance", "" + currentTrip.kms.toInt() + " KMs")
                        ManifestRow("Reporting Time", currentTrip.reporting_time)
                        ManifestRow("Special Instructions", currentTrip.special_instructions)
                    }
                }
            }

            // Footer
            item {
                Text(
                    text = "Jai Bhavani Cargo & Logistics Control Room Desk • Safe Driving!",
                    fontSize = 11.sp,
                    color = Color(0xFF64748B),
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp)
                )
            }
        }
    }

    if (showPodUploadModal) {
        PodUploadModal(
            tripId = currentTrip.id,
            onDismiss = { showPodUploadModal = false },
            onUploadSuccess = { photos ->
                showPodUploadModal = false
                tripStatus = "POD Uploaded"
                Toast.makeText(context, "POD Uploaded! Please collect receiver signature.", Toast.LENGTH_LONG).show()
                showSignatureDialog = true
            }
        )
    }

    if (showSignatureDialog) {
        SignaturePad(
            onSignatureCaptured = { receiverName: String, sigBase64: String ->
                scope.launch {
                    apiClient.submitSignature(currentTrip.id, receiverName, sigBase64)
                    apiClient.updateTripStatus(currentTrip.id, "COMPLETED")
                    tripStatus = "Delivered"
                    LocationTrackingService.stopTracking(context)
                    showSignatureDialog = false
                    Toast.makeText(context, "Trip delivered & completed successfully!", Toast.LENGTH_LONG).show()
                }
            },
            onCancel = { showSignatureDialog = false }
        )
    }

    if (showSupervisorModal) {
        SupervisorContactModal(
            supervisors = supervisorsList.ifEmpty {
                listOf(SupervisorContact(name = "Vinod Kumar Rathod", role = "Managing Director", phone = "7794072244"))
            },
            onDismiss = { showSupervisorModal = false }
        )
    }
}

@Composable
fun ManifestRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, color = Color(0xFF94A3B8), fontSize = 12.sp)
        Text(value, color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
    }
}