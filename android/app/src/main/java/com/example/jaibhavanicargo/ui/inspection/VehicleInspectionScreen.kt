package com.example.jaibhavanicargo.ui.inspection

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.local.OfflineSyncQueue
import com.example.jaibhavanicargo.data.models.VehicleComplaint
import com.example.jaibhavanicargo.data.models.VehicleInspectionItem
import com.example.jaibhavanicargo.service.NotificationHelper
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VehicleInspectionScreen(
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }
    val syncQueue = remember { OfflineSyncQueue(context) }
    val sessionManager = remember { DriverSessionManager(context) }
    val profile = sessionManager.getDriverProfile()
    val truckNumber = profile.assigned_truck.ifBlank { "Unassigned" }

    var selectedTab by remember { mutableStateOf(0) }
    var showAddComplaintDialog by remember { mutableStateOf(false) }
    var isSubmitting by remember { mutableStateOf(false) }
    var isLoadingComplaints by remember { mutableStateOf(false) }
    var isRefreshing by remember { mutableStateOf(false) }

    val inspectionItems = remember {
        mutableStateListOf(
            VehicleInspectionItem("tyres", "Tyre Pressure & Tread Condition", "Chassis & Wheels", true),
            VehicleInspectionItem("brakes", "Air Brakes & Emergency Booster Pressure", "Braking System", true),
            VehicleInspectionItem("lights", "Headlights, Tail Lamps & Turn Indicators", "Electrical", true),
            VehicleInspectionItem("engine", "Engine Oil, Coolant & DEF (AdBlue) Level", "Fluids & Powertrain", true),
            VehicleInspectionItem("fastag", "FASTag Barcode & Windshield Visibility", "Toll & Vision", true),
            VehicleInspectionItem("locks", "Container Rear Door Locks & Seals Integrity", "Cargo Safety", true)
        )
    }

    val complaintsList = remember { mutableStateListOf<VehicleComplaint>() }

    var complaintCategory by remember { mutableStateOf("Mechanical") }
    var complaintDesc by remember { mutableStateOf("") }
    var complaintSeverity by remember { mutableStateOf("Medium") }

    fun loadComplaints() {
        scope.launch {
            isRefreshing = true
            isLoadingComplaints = complaintsList.isEmpty()
            syncQueue.flush(apiClient)
            apiClient.getMaintenanceProblems(truckNumber)
                .onSuccess { list ->
                    complaintsList.clear()
                    complaintsList.addAll(list)
                }
            isLoadingComplaints = false
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        loadComplaints()
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Inspection & Defects", fontWeight = FontWeight.Bold, color = CargoTextPrimary, fontSize = 17.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            TabRow(
                selectedTabIndex = selectedTab,
                containerColor = CargoCard,
                contentColor = CargoTextPrimary
            ) {
                Tab(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    text = { Text("Daily Check", fontWeight = FontWeight.Bold, color = if (selectedTab == 0) CargoEmerald else CargoTextMuted) }
                )
                Tab(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    text = { Text("Defect Tickets (${complaintsList.size})", fontWeight = FontWeight.Bold, color = if (selectedTab == 1) CargoPrimaryLight else CargoTextMuted) }
                )
            }

            if (selectedTab == 0) {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    contentPadding = PaddingValues(bottom = 24.dp)
                ) {
                    item {
                        val passedCount = inspectionItems.count { it.isPassed }
                        val totalCount = inspectionItems.size.coerceAtLeast(1)
                        val progress = passedCount.toFloat() / totalCount.toFloat()
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(18.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.4f))
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text("2026 PRE-TRIP DVIR WALKAROUND", fontWeight = FontWeight.ExtraBold, fontSize = 10.sp, color = CargoEmerald, letterSpacing = 0.6.sp)
                                    Text("$passedCount / $totalCount OK", fontWeight = FontWeight.ExtraBold, fontSize = 11.sp, color = if (passedCount == totalCount) CargoEmerald else CargoAmber)
                                }
                                Text(
                                    text = "$truckNumber • ${SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(Date())}",
                                    color = CargoTextPrimary,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold
                                )
                                LinearProgressIndicator(
                                    progress = { progress },
                                    modifier = Modifier.fillMaxWidth().height(6.dp),
                                    color = if (passedCount == totalCount) CargoEmerald else CargoAmber,
                                    trackColor = CargoBorder
                                )
                            }
                        }
                    }

                    itemsIndexed(inspectionItems) { index, item ->
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, if (item.isPassed) CargoBorder else CargoRose.copy(alpha = 0.6f))
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f).padding(end = 10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text(item.category.uppercase(), color = CargoTextMuted, fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.5.sp)
                                    Text(item.title, fontWeight = FontWeight.Bold, color = CargoTextPrimary, fontSize = 13.sp)
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    FilterChip(
                                        selected = item.isPassed,
                                        onClick = { inspectionItems[index] = item.copy(isPassed = true) },
                                        label = { Text("PASS", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = CargoEmerald.copy(alpha = 0.22f),
                                            selectedLabelColor = CargoEmerald
                                        )
                                    )
                                    FilterChip(
                                        selected = !item.isPassed,
                                        onClick = { inspectionItems[index] = item.copy(isPassed = false) },
                                        label = { Text("DEFECT", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = CargoRose.copy(alpha = 0.22f),
                                            selectedLabelColor = CargoRose
                                        )
                                    )
                                }
                            }
                        }
                    }

                    item {
                        val failedItems = inspectionItems.filter { !it.isPassed }
                        Button(
                            enabled = !isSubmitting,
                            onClick = {
                                if (failedItems.isEmpty()) {
                                    Toast.makeText(context, "All checks passed for $truckNumber!", Toast.LENGTH_SHORT).show()
                                    NotificationHelper.showMaintenanceNotification(context, "Pre-Trip Check Passed", "Vehicle $truckNumber cleared for dispatch.")
                                } else {
                                    isSubmitting = true
                                    val summary = "Pre-trip check FAILED: " + failedItems.joinToString(", ") { it.title }
                                    scope.launch {
                                        apiClient.submitMaintenanceProblem("Inspection", summary, "High")
                                            .onSuccess { msg ->
                                                Toast.makeText(context, "Defects synced to website! $msg", Toast.LENGTH_LONG).show()
                                                loadComplaints()
                                                selectedTab = 1
                                            }
                                            .onFailure { err ->
                                                Toast.makeText(context, err.message ?: "Failed to sync defects", Toast.LENGTH_LONG).show()
                                            }
                                        isSubmitting = false
                                    }
                                }
                            },
                            modifier = Modifier.fillMaxWidth().height(50.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (failedItems.isEmpty()) CargoEmerald else CargoAmber
                            )
                        ) {
                            if (isSubmitting) {
                                CircularProgressIndicator(color = Color.Black, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                            } else {
                                Icon(
                                    if (failedItems.isEmpty()) Icons.Default.CheckCircle else Icons.Default.ReportProblem,
                                    contentDescription = null,
                                    tint = Color.Black
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (failedItems.isEmpty()) "CONFIRM ALL OK" else "SYNC ${failedItems.size} DEFECT(S) TO WEBSITE",
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.Black
                                )
                            }
                        }
                    }
                }
            } else {
                PullToRefreshBox(
                    isRefreshing = isRefreshing,
                    onRefresh = { loadComplaints() },
                    modifier = Modifier.fillMaxSize()
                ) {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        contentPadding = PaddingValues(bottom = 24.dp)
                    ) {
                        item {
                            Button(
                                onClick = { showAddComplaintDialog = true },
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                shape = RoundedCornerShape(14.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary)
                            ) {
                                Icon(Icons.Default.ReportProblem, contentDescription = null, tint = Color.White)
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("REPORT DEFECT / BREAKDOWN", fontWeight = FontWeight.Bold)
                            }
                        }

                        if (isLoadingComplaints) {
                            item {
                                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                                    CircularProgressIndicator(color = CargoPrimary)
                                }
                            }
                        } else if (complaintsList.isEmpty()) {
                            item {
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    colors = CardDefaults.cardColors(containerColor = CargoCard),
                                    border = BorderStroke(1.dp, CargoBorder)
                                ) {
                                    Column(
                                        modifier = Modifier.fillMaxWidth().padding(24.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Icon(Icons.Default.VerifiedUser, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(36.dp))
                                        Text("No open defect tickets", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                                        Text("All defects reported for $truckNumber sync straight to the website maintenance panel.", color = CargoTextMuted, fontSize = 12.sp, textAlign = TextAlign.Center)
                                    }
                                }
                            }
                        } else {
                            items(complaintsList, key = { it.id }) { cmp ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                    colors = CardDefaults.cardColors(containerColor = CargoCard),
                                    border = BorderStroke(1.dp, CargoBorder)
                                ) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(cmp.issue_title, fontWeight = FontWeight.Bold, color = CargoTextPrimary, fontSize = 14.sp)
                                            Surface(
                                                shape = RoundedCornerShape(6.dp),
                                                color = if (cmp.status.equals("Resolved", true)) CargoEmerald.copy(alpha = 0.15f) else CargoAmber.copy(alpha = 0.15f)
                                            ) {
                                                Text(
                                                    text = cmp.status,
                                                    color = if (cmp.status.equals("Resolved", true)) CargoEmerald else CargoAmber,
                                                    fontWeight = FontWeight.Bold,
                                                    fontSize = 10.sp,
                                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                                )
                                            }
                                        }
                                        Text(cmp.description, color = CargoTextSecondary, fontSize = 12.sp)
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(cmp.date, color = CargoTextMuted, fontSize = 10.sp)
                                            Text(
                                                text = "Severity: ${cmp.severity}",
                                                color = if (cmp.severity.equals("High", true)) CargoRose else CargoPrimaryLight,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 10.sp
                                            )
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

    if (showAddComplaintDialog) {
        val categories = listOf("Mechanical", "Tyres", "Electrical", "Brakes", "Engine", "Other")
        val severities = listOf("Low", "Medium", "High")

        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddComplaintDialog = false },
            containerColor = CargoSurface,
            title = { Text("Report Vehicle Defect", fontWeight = FontWeight.Bold, color = CargoTextPrimary, fontSize = 16.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                        categories.take(3).forEach { cat ->
                            FilterChip(
                                selected = complaintCategory == cat,
                                onClick = { complaintCategory = cat },
                                label = { Text(cat, fontSize = 11.sp) }
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                        categories.drop(3).forEach { cat ->
                            FilterChip(
                                selected = complaintCategory == cat,
                                onClick = { complaintCategory = cat },
                                label = { Text(cat, fontSize = 11.sp) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = complaintDesc,
                        onValueChange = { complaintDesc = it },
                        label = { Text("Describe the issue & location") },
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        severities.forEach { sev ->
                            FilterChip(
                                selected = complaintSeverity == sev,
                                onClick = { complaintSeverity = sev },
                                label = { Text(sev, fontSize = 11.sp) }
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !isSubmitting,
                    onClick = {
                        if (complaintDesc.isBlank()) {
                            Toast.makeText(context, "Please describe the issue", Toast.LENGTH_SHORT).show()
                            return@Button
                        }
                        isSubmitting = true
                        scope.launch {
                            apiClient.submitMaintenanceProblem(complaintCategory, complaintDesc, complaintSeverity)
                                .onSuccess { msg ->
                                    complaintDesc = ""
                                    showAddComplaintDialog = false
                                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    NotificationHelper.showMaintenanceNotification(context, "Defect Reported", "Synced to website workshop panel.")
                                    loadComplaints()
                                }
                                .onFailure {
                                    syncQueue.enqueueDefect(complaintCategory, complaintDesc, complaintSeverity)
                                    complaintDesc = ""
                                    showAddComplaintDialog = false
                                    Toast.makeText(context, "Saved offline! Will sync to website when signal returns.", Toast.LENGTH_LONG).show()
                                }
                            isSubmitting = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary)
                ) {
                    Text(if (isSubmitting) "Sending..." else "Submit Ticket", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showAddComplaintDialog = false }) {
                    Text("Cancel", color = CargoTextSecondary)
                }
            }
        )
    }
}
