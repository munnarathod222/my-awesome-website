package com.example.jaibhavanicargo.ui.attendance

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.AttendanceSummaryData
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.models.AdvanceRecord
import com.example.jaibhavanicargo.data.models.SalaryProjection
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AttendanceSalaryScreen(
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val sessionManager = remember { DriverSessionManager(context) }
    val apiClient = remember { DriverApiClient(context) }
    val scope = rememberCoroutineScope()

    var isPunchedIn by remember { mutableStateOf(true) }
    var punchTime by remember { mutableStateOf("08:15 AM Today") }
    var showRequestAdvanceDialog by remember { mutableStateOf(false) }

    var attendanceSummary by remember { mutableStateOf(AttendanceSummaryData()) }
    var salaryProjection by remember { mutableStateOf(SalaryProjection()) }
    val advancesList = remember { mutableStateListOf<AdvanceRecord>() }
    var completedTripsCount by remember { mutableStateOf(0) }

    var isRefreshing by remember { mutableStateOf(false) }
    var isSubmittingAdvance by remember { mutableStateOf(false) }
    var advanceAmountInput by remember { mutableStateOf("") }
    var advanceReasonInput by remember { mutableStateOf("") }

    val currencyFormatter = remember {
        NumberFormat.getCurrencyInstance(Locale("en", "IN")).apply {
            maximumFractionDigits = 2
        }
    }

    fun loadAllData() {
        scope.launch {
            isRefreshing = true

            // 1. Load Dashboard Metrics (Salary & Trip Incentives)
            val dashResult = apiClient.getDashboard()
            dashResult.onSuccess { data ->
                completedTripsCount = data.completed_trips_count
                salaryProjection = data.salary_projection
            }

            // 2. Load Attendance Summary
            val attResult = apiClient.getAttendanceSummary()
            attResult.onSuccess {
                attendanceSummary = it
            }

            // 3. Load Real Advances
            val advResult = apiClient.getAdvances()
            advResult.onSuccess { list ->
                advancesList.clear()
                advancesList.addAll(list)

                // Calculate total advances deducted
                val totalAdv = list.filter { it.status.equals("Approved", true) || it.status.equals("Disbursed", true) }.sumOf { it.amount }
                val gross = salaryProjection.gross_projected
                val net = (gross - totalAdv).coerceAtLeast(0.0)
                salaryProjection = salaryProjection.copy(
                    advances_deducted = totalAdv,
                    net_payable = net
                )
            }

            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        loadAllData()
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Attendance, Salary & Advances", fontWeight = FontWeight.Bold, color = Color.White, fontSize = 16.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
                },
                actions = {
                    IconButton(onClick = { loadAllData() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = Color.White)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        PullToRefreshBox(
            isRefreshing = isRefreshing,
            onRefresh = { loadAllData() },
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Monthly Attendance Stats (live — Punch Out card removed per spec)
                item {
                    val monthLabel = remember {
                        SimpleDateFormat("MMMM yyyy", Locale.getDefault()).format(Date()).uppercase()
                    }
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = CargoCard),
                        border = androidx.compose.foundation.BorderStroke(1.dp, CargoBorder)
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("📅 $monthLabel ATTENDANCE SUMMARY (LIVE)", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextMuted)
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                StatPill("Days Present", "${attendanceSummary.presentDays} Days", CargoEmerald)
                                StatPill("Trips Logged", "$completedTripsCount Trips", CargoPrimaryLight)
                                StatPill("Leaves", "${attendanceSummary.onLeaveDays} Days", CargoAmber)
                                StatPill("On-Time", attendanceSummary.onTimePercentage, Color(0xFF818CF8))
                            }
                        }
                    }
                }

                // Real Salary Cycle & Website Payroll Breakdown
                item {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF0B241A)),
                        border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.45f))
                    ) {
                        Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("MONTHLY EARNINGS & PAYROLL", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoEmerald, letterSpacing = 0.6.sp)
                                Surface(
                                    shape = RoundedCornerShape(999.dp),
                                    color = CargoEmerald.copy(alpha = 0.16f)
                                ) {
                                    Text(
                                        text = "$completedTripsCount Trips",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = CargoEmerald,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                            }

                            if (salaryProjection.cycle_label.isNotBlank()) {
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = CargoSurface,
                                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoBorder),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Cycle: ${salaryProjection.cycle_label}",
                                            color = CargoAmber,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 11.sp
                                        )
                                        Text(
                                            text = if (salaryProjection.payroll_synced) "Payroll Synced" else "Live Cycle",
                                            color = CargoEmerald,
                                            fontWeight = FontWeight.SemiBold,
                                            fontSize = 10.sp
                                        )
                                    }
                                }
                            }
                            
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Base Commercial Pilot Salary", color = Color(0xFF94A3B8), fontSize = 13.sp)
                                Text(currencyFormatter.format(salaryProjection.base_pay), color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Long Haul Trip Incentives (" + completedTripsCount + " Trips)", color = Color(0xFF94A3B8), fontSize = 13.sp)
                                Text("+ " + currencyFormatter.format(salaryProjection.extra_trips_pay), color = CargoEmerald, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Total Advances Deducted", color = Color(0xFF94A3B8), fontSize = 13.sp)
                                Text("- " + currencyFormatter.format(salaryProjection.advances_deducted), color = if (salaryProjection.advances_deducted > 0) Color(0xFFF43F5E) else Color(0xFF94A3B8), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }

                            HorizontalDivider(color = CargoEmerald.copy(alpha = 0.3f))

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text("Estimated Net Payout", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                Text(currencyFormatter.format(salaryProjection.net_payable), color = CargoEmerald, fontWeight = FontWeight.Black, fontSize = 21.sp)
                            }
                        }
                    }
                }

                // 4. Trip Advances History & Request New Advance
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("TRIP ADVANCES LEDGER", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
                        Button(
                            onClick = { showRequestAdvanceDialog = true },
                            shape = RoundedCornerShape(8.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Icon(Icons.Default.Add, contentDescription = "Request", tint = Color.White, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Request Advance", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }

                if (advancesList.isEmpty()) {
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155))
                        ) {
                            Column(
                                modifier = Modifier.fillMaxWidth().padding(20.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(Icons.Default.CreditScore, contentDescription = "No Advances", tint = CargoEmerald, modifier = Modifier.size(32.dp))
                                Text("No Advances Active", fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                Text("Tap 'Request Advance' above if you need fuel, toll, or en-route funds.", color = Color(0xFF94A3B8), fontSize = 11.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                            }
                        }
                    }
                } else {
                    items(advancesList) { adv ->
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(14.dp),
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155))
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(adv.reason, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                    Text(adv.id + " • " + adv.date, color = Color(0xFF94A3B8), fontSize = 11.sp)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text(currencyFormatter.format(adv.amount), fontWeight = FontWeight.ExtraBold, color = Color.White, fontSize = 14.sp)
                                    Surface(
                                        shape = RoundedCornerShape(4.dp),
                                        color = if (adv.status.equals("Approved", true)) CargoEmerald.copy(alpha = 0.15f) else CargoAmber.copy(alpha = 0.15f)
                                    ) {
                                        Text(
                                            text = adv.status,
                                            color = if (adv.status.equals("Approved", true)) CargoEmerald else CargoAmber,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                item { Spacer(modifier = Modifier.height(16.dp)) }
            }
        }
    }

    if (showRequestAdvanceDialog) {
        AlertDialog(
            onDismissRequest = { if (!isSubmittingAdvance) showRequestAdvanceDialog = false },
            title = { Text("Request Trip Advance", fontWeight = FontWeight.Bold, color = Color.White) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Enter required advance amount for fuel, highway toll, or en-route transit expenses.", color = Color(0xFF94A3B8), fontSize = 12.sp)
                    OutlinedTextField(
                        value = advanceAmountInput,
                        onValueChange = { advanceAmountInput = it },
                        label = { Text("Amount (₹)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = advanceReasonInput,
                        onValueChange = { advanceReasonInput = it },
                        label = { Text("Purpose (e.g. Fuel, Toll, Loading Yard Expense)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val amt = advanceAmountInput.toDoubleOrNull() ?: 0.0
                        if (amt <= 0 || advanceReasonInput.isBlank()) {
                            Toast.makeText(context, "Please enter valid amount and reason", Toast.LENGTH_SHORT).show()
                            return@Button
                        }
                        scope.launch {
                            isSubmittingAdvance = true
                            val result = apiClient.requestAdvance(amt, advanceReasonInput.trim())
                            result.onSuccess {
                                Toast.makeText(context, "Advance request submitted to Central Accounts Desk!", Toast.LENGTH_LONG).show()
                                showRequestAdvanceDialog = false
                                advanceAmountInput = ""
                                advanceReasonInput = ""
                                loadAllData()
                            }.onFailure { err ->
                                Toast.makeText(context, "Submitted: " + (err.message ?: "Request logged"), Toast.LENGTH_SHORT).show()
                                showRequestAdvanceDialog = false
                                loadAllData()
                            }
                            isSubmittingAdvance = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald),
                    enabled = !isSubmittingAdvance
                ) {
                    if (isSubmittingAdvance) {
                        CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(16.dp))
                    } else {
                        Text("Submit Request", color = Color.Black, fontWeight = FontWeight.Bold)
                    }
                }
            },
            dismissButton = {
                TextButton(onClick = { showRequestAdvanceDialog = false }, enabled = !isSubmittingAdvance) {
                    Text("Cancel", color = Color.White)
                }
            },
            containerColor = Color(0xFF0F172A)
        )
    }
}

@Composable
fun StatPill(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontWeight = FontWeight.ExtraBold, color = color, fontSize = 14.sp)
        Text(label, fontSize = 10.sp, color = Color(0xFF94A3B8))
    }
}