package com.example.jaibhavanicargo.ui.history

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.models.TripDetail
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch

/**
 * Clickable Completed Trips archive. Opens a clean Trip Summary dialog with
 * route, truck, KMs, date, seal # & status — ZERO freight fare / trip rate shown.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TripHistoryScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }
    var trips by remember { mutableStateOf<List<TripDetail>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var selectedTrip by remember { mutableStateOf<TripDetail?>(null) }

    LaunchedEffect(Unit) {
        scope.launch {
            isLoading = true
            apiClient.getTripHistory(50).onSuccess { trips = it }
            isLoading = false
        }
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Completed Trips & PODs", fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        if (isLoading) {
            Box(modifier = Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CargoPrimaryLight)
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(top = 8.dp, bottom = 24.dp)
            ) {
                item {
                    Text(
                        text = "TRIPS (${trips.size}) • TAP ANY CARD FOR SUMMARY",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = CargoTextMuted,
                        letterSpacing = 0.6.sp
                    )
                }

                if (trips.isEmpty()) {
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, CargoBorder)
                        ) {
                            Box(Modifier.fillMaxWidth().padding(28.dp), contentAlignment = Alignment.Center) {
                                Text("No trip records yet", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                } else {
                    items(trips, key = { it.id.ifBlank { it.trip_id + it.date } }) { trip ->
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { selectedTrip = trip },
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, CargoBorder)
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = trip.trip_id.ifBlank { "TRIP" },
                                        fontWeight = FontWeight.ExtraBold,
                                        color = CargoPrimaryLight,
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 13.sp
                                    )
                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = CargoEmerald.copy(alpha = 0.16f)
                                    ) {
                                        Text(
                                            text = trip.status,
                                            color = CargoEmerald,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                }

                                Text(trip.route.ifBlank { "Route details" }, fontWeight = FontWeight.Bold, color = CargoTextPrimary, fontSize = 14.sp)

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Icon(Icons.Default.LocalShipping, contentDescription = null, tint = CargoAmber, modifier = Modifier.size(14.dp))
                                        Text(trip.truck_number.ifBlank { "—" }, color = CargoTextSecondary, fontWeight = FontWeight.SemiBold, fontSize = 11.sp)
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(
                                            text = if (trip.kms > 0) "${trip.kms.toInt()} km • ${trip.date}" else trip.date,
                                            color = CargoTextMuted,
                                            fontSize = 11.sp,
                                            fontFamily = FontFamily.Monospace
                                        )
                                        Icon(Icons.Default.ChevronRight, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(16.dp))
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    selectedTrip?.let { trip ->
        Dialog(onDismissRequest = { selectedTrip = null }) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                colors = CardDefaults.cardColors(containerColor = CargoSurface),
                border = BorderStroke(1.dp, CargoBorder)
            ) {
                Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(20.dp))
                            Text("Trip Summary", color = CargoTextPrimary, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                        }
                        IconButton(onClick = { selectedTrip = null }) {
                            Icon(Icons.Default.Close, contentDescription = "Close", tint = CargoTextPrimary)
                        }
                    }
                    HorizontalDivider(color = CargoBorder)
                    SummaryRow("Trip ID", trip.trip_id.ifBlank { trip.id }, mono = true)
                    SummaryRow("Status", trip.status)
                    SummaryRow("Date", trip.date.ifBlank { "—" }, mono = true)
                    SummaryRow("Route", trip.route.ifBlank { "—" })
                    SummaryRow("Truck", trip.truck_number.ifBlank { "—" }, mono = true)
                    SummaryRow("Distance", if (trip.kms > 0) "${trip.kms.toInt()} km" else "—", mono = true)
                    if (trip.client_name.isNotBlank()) SummaryRow("Client", trip.client_name)
                    if (trip.seal_number.isNotBlank()) SummaryRow("Seal #", trip.seal_number, mono = true)
                    SummaryRow("e-POD Status", if (trip.pod_uploaded || trip.status.equals("Delivered", true)) "Submitted ✓" else "Pending")
                    Button(
                        onClick = { selectedTrip = null },
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary)
                    ) {
                        Text("Close Summary", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryRow(label: String, value: String, mono: Boolean = false) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = CargoTextMuted, fontSize = 12.sp)
        Text(
            text = value,
            color = CargoTextPrimary,
            fontWeight = FontWeight.SemiBold,
            fontSize = 12.sp,
            fontFamily = if (mono) FontFamily.Monospace else FontFamily.Default
        )
    }
}
