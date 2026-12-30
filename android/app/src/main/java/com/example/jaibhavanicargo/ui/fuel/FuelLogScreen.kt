package com.example.jaibhavanicargo.ui.fuel

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.LocalGasStation
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.local.OfflineSyncQueue
import com.example.jaibhavanicargo.data.models.FuelLogRecord
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FuelLogScreen(
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }
    val syncQueue = remember { OfflineSyncQueue(context) }
    val sessionManager = remember { DriverSessionManager(context) }
    val profile = remember { sessionManager.getDriverProfile() }

    val logs = remember { mutableStateListOf<FuelLogRecord>() }
    var pendingSyncCount by remember { mutableStateOf(syncQueue.getPendingCount()) }
    var isLoading by remember { mutableStateOf(true) }
    var isRefreshing by remember { mutableStateOf(false) }
    var showAddDialog by remember { mutableStateOf(false) }
    var isSubmitting by remember { mutableStateOf(false) }

    var kmsInput by remember { mutableStateOf("") }
    var litersInput by remember { mutableStateOf("") }
    var costInput by remember { mutableStateOf("") }
    var paymentMethod by remember { mutableStateOf("Cash") }
    var notesInput by remember { mutableStateOf("") }

    fun loadLogs() {
        scope.launch {
            isRefreshing = true
            val (synced, remaining) = syncQueue.flush(apiClient)
            pendingSyncCount = remaining
            if (synced > 0) {
                Toast.makeText(context, "Synced $synced offline entry(s) to website!", Toast.LENGTH_SHORT).show()
            }
            apiClient.getFuelLogs()
                .onSuccess { list ->
                    logs.clear()
                    logs.addAll(list)
                }
            isLoading = false
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        loadLogs()
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Fuel Tracker", fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { showAddDialog = true },
                containerColor = CargoEmerald,
                contentColor = Color.Black,
                icon = { Icon(Icons.Default.Add, contentDescription = null) },
                text = { Text("Log Fuel", fontWeight = FontWeight.Bold) }
            )
        }
    ) { padding ->
        PullToRefreshBox(
            isRefreshing = isRefreshing,
            onRefresh = { loadLogs() },
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            when {
                isLoading -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = CargoPrimary)
                    }
                }
                logs.isEmpty() -> {
                    Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.LocalGasStation, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(48.dp))
                            Text("No fuel logs yet", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                            Text(
                                text = "Log diesel refills for ${profile.assigned_truck.ifBlank { "your truck" }}. Entries sync directly to the website Fuel Tracker & Expenses.",
                                color = CargoTextMuted,
                                fontSize = 12.sp,
                                textAlign = TextAlign.Center
                            )
                        }
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        contentPadding = PaddingValues(top = 8.dp, bottom = 88.dp)
                    ) {
                        item {
                            val totalSpent = logs.sumOf { it.total_cost }
                            val totalLiters = logs.sumOf { it.liters }
                            val totalKms = logs.sumOf { it.distance_driven }
                            val avgKmL = if (totalLiters > 0 && totalKms > 0) String.format(Locale.US, "%.2f", totalKms / totalLiters) else "—"
                            val monthName = java.text.SimpleDateFormat("MMMM yyyy", Locale.getDefault()).format(java.util.Date()).uppercase()
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(18.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoSurface),
                                border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.4f))
                            ) {
                                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("$monthName FUEL SUMMARY (${logs.size} ENTRIES)", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoEmerald)
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Column {
                                            Text("Total Spend", fontSize = 10.sp, color = CargoTextMuted)
                                            Text("₹${String.format(Locale.US, "%,.0f", totalSpent)}", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextPrimary)
                                        }
                                        Column {
                                            Text("Litres", fontSize = 10.sp, color = CargoTextMuted)
                                            Text(String.format(Locale.US, "%.1f L", totalLiters), fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = CargoAmber)
                                        }
                                        Column(horizontalAlignment = Alignment.End) {
                                            Text("Avg Mileage", fontSize = 10.sp, color = CargoTextMuted)
                                            Text("$avgKmL km/L", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = CargoEmerald)
                                        }
                                    }
                                }
                            }
                        }
                        items(logs, key = { it.id }) { log ->
                            val mileage = if (log.liters > 0 && log.distance_driven > 0) {
                                String.format(Locale.US, "%.2f km/L", log.distance_driven / log.liters)
                            } else "—"
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, CargoBorder)
                            ) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        val amountText = "₹${String.format(Locale.US, "%,.0f", log.total_cost)}"
                                        val litersText = if (log.liters > 0.0) " • ${String.format(Locale.US, "%.1f L", log.liters)}" else ""
                                        Text(
                                            text = amountText + litersText,
                                            color = CargoTextPrimary,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 15.sp
                                        )
                                        Text(log.date.take(10), color = CargoTextMuted, fontSize = 11.sp)
                                    }
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("Distance: ${log.distance_driven.toInt()} km", color = CargoTextSecondary, fontSize = 12.sp)
                                        Text(mileage, color = CargoEmerald, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                    }
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("Payment: ${log.payment_method}", color = CargoTextMuted, fontSize = 11.sp)
                                        if (log.source == "expense") {
                                            Text("Expense Log", color = CargoPrimaryLight, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        val methods = listOf("Cash", "Diesel Card", "UPI", "Company Account")
        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddDialog = false },
            containerColor = CargoSurface,
            title = { Text("Log Diesel Refill", color = CargoTextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = kmsInput,
                        onValueChange = { kmsInput = it.filter { c -> c.isDigit() || c == '.' } },
                        label = { Text("Distance Driven (KMs)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = litersInput,
                        onValueChange = { litersInput = it.filter { c -> c.isDigit() || c == '.' } },
                        label = { Text("Litres Filled") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = costInput,
                        onValueChange = { costInput = it.filter { c -> c.isDigit() || c == '.' } },
                        label = { Text("Total Cost (₹)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        methods.take(2).forEach { m ->
                            FilterChip(selected = paymentMethod == m, onClick = { paymentMethod = m }, label = { Text(m, fontSize = 11.sp) })
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        methods.drop(2).forEach { m ->
                            FilterChip(selected = paymentMethod == m, onClick = { paymentMethod = m }, label = { Text(m, fontSize = 11.sp) })
                        }
                    }
                    OutlinedTextField(
                        value = notesInput,
                        onValueChange = { notesInput = it },
                        label = { Text("Pump name / notes (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    enabled = !isSubmitting,
                    onClick = {
                        val kms = kmsInput.toDoubleOrNull() ?: 0.0
                        val liters = litersInput.toDoubleOrNull() ?: 0.0
                        val cost = costInput.toDoubleOrNull() ?: 0.0
                        if (kms <= 0 || liters <= 0 || cost <= 0) {
                            Toast.makeText(context, "Enter valid KMs, litres, and cost", Toast.LENGTH_SHORT).show()
                            return@Button
                        }
                        isSubmitting = true
                        scope.launch {
                            apiClient.submitFuelLog(kms, liters, cost, paymentMethod, notesInput)
                                .onSuccess { msg ->
                                    kmsInput = ""; litersInput = ""; costInput = ""; notesInput = ""
                                    showAddDialog = false
                                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    loadLogs()
                                }
                                .onFailure { err ->
                                    syncQueue.enqueueFuelLog(kms, liters, cost, paymentMethod, notesInput)
                                    pendingSyncCount = syncQueue.getPendingCount()
                                    kmsInput = ""; litersInput = ""; costInput = ""; notesInput = ""
                                    showAddDialog = false
                                    Toast.makeText(
                                        context,
                                        "Saved offline! Will sync automatically when signal returns.",
                                        Toast.LENGTH_LONG
                                    ).show()
                                }
                            isSubmitting = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                ) {
                    Text(if (isSubmitting) "Syncing..." else "Save & Sync", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showAddDialog = false }) {
                    Text("Cancel", color = CargoTextSecondary)
                }
            }
        )
    }
}
