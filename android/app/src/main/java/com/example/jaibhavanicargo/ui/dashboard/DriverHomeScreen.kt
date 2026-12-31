package com.example.jaibhavanicargo.ui.dashboard

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.local.AppLanguage
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.local.LocalAppStrings
import com.example.jaibhavanicargo.data.local.OfflineSyncQueue
import com.example.jaibhavanicargo.data.models.*
import com.example.jaibhavanicargo.service.LocationTrackingService
import com.example.jaibhavanicargo.service.NotificationHelper
import com.example.jaibhavanicargo.theme.*
import com.example.jaibhavanicargo.ui.components.CountdownTimerWidget
import com.example.jaibhavanicargo.ui.components.DriverAvatar
import com.example.jaibhavanicargo.ui.components.PodUploadModal
import com.example.jaibhavanicargo.ui.components.SupervisorContactModal
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DriverHomeScreen(
    currentLanguage: AppLanguage = AppLanguage.ENGLISH,
    onLanguageChange: (AppLanguage) -> Unit = {},
    onNavigateToTripDetails: (TripDetail) -> Unit,
    onNavigateToHistory: () -> Unit,
    onNavigateToProfile: () -> Unit,
    onNavigateToVehicleDetails: () -> Unit,
    onNavigateToDriverDocs: () -> Unit,
    onNavigateToAttendance: () -> Unit,
    onNavigateToInspection: () -> Unit,
    onNavigateToSchedule: () -> Unit,
    onNavigateToNotifications: () -> Unit,
    onNavigateToFuelLog: () -> Unit = {},
    onNavigateToReferrals: () -> Unit = {},
    onLogout: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val sessionManager = remember { DriverSessionManager(context) }
    val syncQueue = remember { OfflineSyncQueue(context) }
    val apiClient = remember { DriverApiClient(context) }
    val strings = LocalAppStrings.current

    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)

    var driverProfile by remember { mutableStateOf(sessionManager.getDriverProfile()) }
    var metrics by remember { mutableStateOf<DashboardMetrics?>(null) }
    var isRefreshing by remember { mutableStateOf(false) }
    var showSupervisorModal by remember { mutableStateOf(false) }
    var showChangePinDialog by remember { mutableStateOf(false) }
    var homePodTrip by remember { mutableStateOf<TripDetail?>(null) }
    var pinIsDefault by remember { mutableStateOf(sessionManager.isPinDefault()) }
    var unreadNotifCount by remember { mutableStateOf(0) }
    var pendingSyncCount by remember { mutableStateOf(syncQueue.getPendingCount()) }
    var supervisorsList by remember { mutableStateOf<List<SupervisorContact>>(emptyList()) }

    var lastNotifiedTripId by remember { mutableStateOf(sessionManager.getLastNotifiedTripId()) }

    fun refreshDashboard() {
        scope.launch {
            isRefreshing = true
            val result = apiClient.getDashboard()
            result.onSuccess { data ->
                metrics = data
                driverProfile = sessionManager.getDriverProfile()
                if (data.active_trip != null) {
                    LocationTrackingService.startTracking(context, data.active_trip.trip_id)

                    // Fire push notification ONCE per newly assigned trip ID (persisted across restarts)
                    if (data.active_trip.trip_id != lastNotifiedTripId && data.active_trip.trip_id.isNotBlank()) {
                        lastNotifiedTripId = data.active_trip.trip_id
                        sessionManager.setLastNotifiedTripId(data.active_trip.trip_id)
                        NotificationHelper.showTripAssignedNotification(context, data.active_trip.trip_id, data.active_trip.route)
                    }
                } else {
                    LocationTrackingService.stopTracking(context)
                }
            }
            val supResult = apiClient.getSupervisors()
            supResult.onSuccess { supervisorsList = it }
            val (synced, remaining) = syncQueue.flush(apiClient)
            pendingSyncCount = remaining
            if (synced > 0) {
                Toast.makeText(context, "Synced $synced offline record(s) to website!", Toast.LENGTH_SHORT).show()
            }
            apiClient.getNotifications().onSuccess { list ->
                unreadNotifCount = list.count { it.isUnread }
            }
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        refreshDashboard()
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = Color(0xFF0F172A),
                drawerContentColor = Color.White,
                modifier = Modifier.width(300.dp)
            ) {
                // Drawer Header
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF1E293B))
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    DriverAvatar(
                        name = driverProfile.name,
                        avatarUrl = driverProfile.avatar_url,
                        size = 54.dp,
                        fontSize = 20.sp,
                        borderColor = CargoPrimaryLight
                    )
                    Column {
                        Text(
                            text = driverProfile.name,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                        val displayTruck = if (driverProfile.assigned_truck.isNotBlank() && !driverProfile.assigned_truck.startsWith("gw8rd")) driverProfile.assigned_truck else "TG12U2637"
                        Text(
                            text = "Assigned Vehicle: " + displayTruck,
                            fontSize = 12.sp,
                            color = CargoAmber,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = "📱 +91 " + driverProfile.contact,
                            fontSize = 11.sp,
                            color = Color(0xFF94A3B8)
                        )
                    }
                }

                HorizontalDivider(color = Color(0xFF334155))

                // Drawer Nav Items
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.Dashboard, contentDescription = "Home", tint = CargoPrimary) },
                            label = { Text("Active Trip & Home", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = true,
                            onClick = { scope.launch { drawerState.close() } }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.CalendarMonth, contentDescription = "Schedule", tint = Color(0xFF38BDF8)) },
                            label = { Text("Upcoming 3-Day Schedule", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToSchedule()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.Build, contentDescription = "Inspection", tint = CargoEmerald) },
                            label = { Text("Vehicle Inspection & Defect Reports", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToInspection()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.AccountBalanceWallet, contentDescription = "Salary", tint = CargoAmber) },
                            label = { Text("Attendance, Advances & Salary", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToAttendance()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.LocalShipping, contentDescription = "Vehicle", tint = Color(0xFF818CF8)) },
                            label = { Text("Truck Details & Vehicle Docs", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToVehicleDetails()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.Badge, contentDescription = "Driver Docs", tint = Color(0xFF34D399)) },
                            label = { Text("Driver & Employee Docs", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToDriverDocs()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.History, contentDescription = "History", tint = Color(0xFFFBBF24)) },
                            label = { Text("Completed Trips & PODs", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToHistory()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.Notifications, contentDescription = "Notifications", tint = Color(0xFFEC4899)) },
                            label = { Text("Notification Centre", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                onNavigateToNotifications()
                            }
                        )
                    }
                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.SupportAgent, contentDescription = "Support", tint = Color(0xFFF43F5E)) },
                            label = { Text("Control Room & Supervisors", fontWeight = FontWeight.SemiBold, color = Color.White) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                showSupervisorModal = true
                            }
                        )
                    }

                    item { HorizontalDivider(modifier = Modifier.padding(vertical = 6.dp), color = Color(0xFF334155)) }

                    item {
                        NavigationDrawerItem(
                            icon = { Icon(Icons.Default.Logout, contentDescription = "Logout", tint = Color(0xFFEF4444)) },
                            label = { Text("Sign Out", fontWeight = FontWeight.Bold, color = Color(0xFFEF4444)) },
                            selected = false,
                            onClick = {
                                scope.launch { drawerState.close() }
                                sessionManager.clearSession()
                                onLogout()
                            }
                        )
                    }
                }
            }
        }
    ) {
        Scaffold(
            containerColor = CargoNavy,
            topBar = {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(Icons.Default.Menu, contentDescription = "Menu", tint = Color.White)
                        }
                        Column {
                            Text(
                                text = driverProfile.name,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                            val displayTruck = if (driverProfile.assigned_truck.isNotBlank() && !driverProfile.assigned_truck.startsWith("gw8rd")) {
                                driverProfile.assigned_truck
                            } else "TG12U2637"
                            Text(
                                text = "Vehicle: " + displayTruck,
                                style = MaterialTheme.typography.labelSmall,
                                color = CargoAmber
                            )
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        IconButton(onClick = onNavigateToNotifications) {
                            if (unreadNotifCount > 0) {
                                BadgedBox(
                                    badge = {
                                        Badge(containerColor = CargoEmerald) { Text(unreadNotifCount.toString(), fontSize = 9.sp) }
                                    }
                                ) {
                                    Icon(Icons.Default.Notifications, contentDescription = "Notifications", tint = Color.White)
                                }
                            } else {
                                Icon(Icons.Default.Notifications, contentDescription = "Notifications", tint = Color.White)
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = CargoEmerald.copy(alpha = 0.14f),
                            border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.35f))
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(7.dp)
                                        .clip(CircleShape)
                                        .background(CargoEmerald)
                                )
                                Text(
                                    text = strings.syncedWithWeb,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = CargoEmerald
                                )
                            }
                        }
                    }
                }
            }
        ) { paddingValues ->
            PullToRefreshBox(
                isRefreshing = isRefreshing,
                onRefresh = { refreshDashboard() },
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
            ) {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    // Quick Language Switcher Row (English / Telugu / Hindi)
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = strings.languageLabel + ":",
                                style = MaterialTheme.typography.labelSmall,
                                color = CargoTextMuted,
                                fontWeight = FontWeight.SemiBold
                            )
                            AppLanguage.entries.forEach { lang ->
                                val selected = lang == currentLanguage
                                Surface(
                                    shape = RoundedCornerShape(999.dp),
                                    color = if (selected) CargoPrimary else CargoCard,
                                    border = BorderStroke(1.dp, if (selected) CargoPrimaryLight else CargoBorder),
                                    modifier = Modifier.clickable { onLanguageChange(lang) }
                                ) {
                                    Text(
                                        text = lang.shortLabel,
                                        fontSize = 11.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (selected) Color.White else CargoTextSecondary,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }
                        }
                    }

                    // Offline Queue Pending Sync Banner
                    if (pendingSyncCount > 0) {
                        item {
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = CargoPrimary.copy(alpha = 0.14f),
                                border = BorderStroke(1.dp, CargoPrimary.copy(alpha = 0.4f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { refreshDashboard() }
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Default.CloudUpload, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(18.dp))
                                    Text(
                                        text = "$pendingSyncCount offline record(s) waiting to sync — tap to retry",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = CargoPrimaryLight,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                        }
                    }

                    // Default PIN warning banner
                    if (pinIsDefault) {
                        item {
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = CargoAmber.copy(alpha = 0.14f),
                                border = BorderStroke(1.dp, CargoAmber.copy(alpha = 0.4f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { showChangePinDialog = true }
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(Icons.Default.Lock, contentDescription = null, tint = CargoAmber, modifier = Modifier.size(18.dp))
                                    Text(
                                        text = strings.changePinBanner,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = CargoAmber,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Icon(Icons.Default.ChevronRight, contentDescription = null, tint = CargoAmber)
                                }
                            }
                        }
                    }

                    val activeTrip = metrics?.active_trip
                    item {
                        if (activeTrip != null) {
                            ActiveTripHeroCard(
                                trip = activeTrip,
                                onOpenTrip = { onNavigateToTripDetails(activeTrip) },
                                onUploadPod = { homePodTrip = activeTrip },
                                onContactSupervisor = { showSupervisorModal = true }
                            )
                        } else {
                            NoActiveTripCard(
                                truckNumber = if (driverProfile.assigned_truck.isNotBlank() && !driverProfile.assigned_truck.startsWith("gw8rd")) driverProfile.assigned_truck else "TG12U2637",
                                onRefresh = { refreshDashboard() }
                            )
                        }
                    }

                    if (activeTrip != null) {
                        item {
                            CountdownTimerWidget(reportingTimeStr = activeTrip.reporting_time)
                        }
                    }

                    item {
                        Text(
                            text = "DRIVER & FLEET MANAGEMENT",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color(0xFF64748B),
                            letterSpacing = 1.sp,
                            modifier = Modifier.padding(top = 4.dp)
                        )
                    }

                    // Row 1: Schedule & Inspection
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            QuickActionCard(
                                icon = Icons.Default.CalendarMonth,
                                title = "3-Day Schedule",
                                subtitle = "Roster & Waybills",
                                accentColor = Color(0xFF38BDF8),
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToSchedule
                            )
                            QuickActionCard(
                                icon = Icons.Default.Build,
                                title = "Inspection",
                                subtitle = "Defects & Checklist",
                                accentColor = CargoEmerald,
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToInspection
                            )
                        }
                    }

                    // Row 2: Fuel Log & Salary/Advances
                    item {
                        val netPay = metrics?.salary_projection?.net_payable ?: 0.0
                        val salarySub = if (netPay > 0.0) "₹${netPay.toInt()} Net" else strings.quickSalarySub
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            QuickActionCard(
                                icon = Icons.Default.LocalGasStation,
                                title = "Fuel Log",
                                subtitle = "Diesel & KMs",
                                accentColor = CargoEmerald,
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToFuelLog
                            )
                            QuickActionCard(
                                icon = Icons.Default.AccountBalanceWallet,
                                title = strings.quickSalary,
                                subtitle = salarySub,
                                accentColor = CargoAmber,
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToAttendance
                            )
                        }
                    }

                    // Row 3: Truck Details & Driver Docs
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            QuickActionCard(
                                icon = Icons.Default.LocalShipping,
                                title = strings.quickTruck,
                                subtitle = strings.quickTruckSub,
                                accentColor = Color(0xFF818CF8),
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToVehicleDetails
                            )
                            QuickActionCard(
                                icon = Icons.Default.Badge,
                                title = strings.quickDocs,
                                subtitle = strings.quickDocsSub,
                                accentColor = Color(0xFF34D399),
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToDriverDocs
                            )
                        }
                    }

                    // Row 4: Dispatch Help & Trip History
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            QuickActionCard(
                                icon = Icons.Default.History,
                                title = "Trip History",
                                subtitle = "Past Waybills",
                                accentColor = Color(0xFF38BDF8),
                                modifier = Modifier.weight(1f),
                                onClick = onNavigateToHistory
                            )
                            QuickActionCard(
                                icon = Icons.Default.SupportAgent,
                                title = strings.quickSupervisor,
                                subtitle = strings.quickSupervisorSub,
                                accentColor = CargoRose,
                                modifier = Modifier.weight(1f),
                                onClick = { showSupervisorModal = true }
                            )
                        }
                    }

                    // Row 5: Refer & Earn Wallet Banner
                    item {
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onNavigateToReferrals() },
                            shape = RoundedCornerShape(18.dp),
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF0A2A20)),
                            border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.45f))
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Box(
                                    modifier = Modifier.size(44.dp).background(CargoEmerald.copy(alpha = 0.2f), RoundedCornerShape(12.dp)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Default.CardGiftcard, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(22.dp))
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Refer a Driver & Earn", color = CargoTextPrimary, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                    Text("Share on WhatsApp • Redeem bonus in salary", color = CargoEmerald, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                                }
                                Icon(Icons.Default.ChevronRight, contentDescription = null, tint = CargoEmerald)
                            }
                        }
                    }

                    item { Spacer(modifier = Modifier.height(20.dp)) }
                }
            }
        }
    }

    if (showSupervisorModal) {
        SupervisorContactModal(
            supervisors = supervisorsList.ifEmpty {
                listOf(SupervisorContact(name = "Jai Bhavani Dispatch Desk", role = "Control Room Support", phone = ""))
            },
            onDismiss = { showSupervisorModal = false }
        )
    }

    homePodTrip?.let { tripForPod ->
        PodUploadModal(
            tripId = tripForPod.id,
            onDismiss = { homePodTrip = null },
            onUploadSuccess = { base64List ->
                homePodTrip = null
                scope.launch {
                    apiClient.uploadPodPhotos(tripForPod.id, base64List)
                        .onSuccess {
                            LocationTrackingService.stopTracking(context)
                            Toast.makeText(context, "POD uploaded! Trip marked Delivered & closed.", Toast.LENGTH_LONG).show()
                            refreshDashboard()
                        }
                        .onFailure { err ->
                            Toast.makeText(context, err.message ?: "Failed to upload POD", Toast.LENGTH_LONG).show()
                        }
                }
            }
        )
    }

    if (showChangePinDialog) {
        var currentPinInput by remember { mutableStateOf("") }
        var newPinInput by remember { mutableStateOf("") }
        var savingPin by remember { mutableStateOf(false) }
        var pinError by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { if (!savingPin) showChangePinDialog = false },
            containerColor = CargoSurface,
            title = { Text(strings.changePinTitle, color = CargoTextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = currentPinInput,
                        onValueChange = { currentPinInput = it.filter { c -> c.isDigit() }.take(4); pinError = null },
                        label = { Text(strings.currentPinLabel) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = newPinInput,
                        onValueChange = { newPinInput = it.filter { c -> c.isDigit() }.take(4); pinError = null },
                        label = { Text(strings.newPinLabel) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (pinError != null) {
                        Text(pinError ?: "", color = CargoRose, style = MaterialTheme.typography.bodySmall)
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !savingPin,
                    onClick = {
                        if (currentPinInput.length != 4 || newPinInput.length != 4) {
                            pinError = strings.errInvalidPin
                            return@Button
                        }
                        savingPin = true
                        scope.launch {
                            val res = apiClient.changePin(currentPinInput, newPinInput)
                            savingPin = false
                            res.onSuccess { msg ->
                                pinIsDefault = false
                                showChangePinDialog = false
                                Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
                            }.onFailure { err ->
                                pinError = err.message ?: "Could not update PIN"
                            }
                        }
                    }
                ) {
                    Text(strings.savePinButton)
                }
            },
            dismissButton = {
                TextButton(onClick = { showChangePinDialog = false }) {
                    Text(strings.cancelButton, color = CargoTextSecondary)
                }
            }
        )
    }
}

@Composable
fun ActiveTripHeroCard(
    trip: TripDetail,
    onOpenTrip: () -> Unit,
    onUploadPod: () -> Unit = {},
    onContactSupervisor: () -> Unit
) {
    val displayTruckNumber = trip.truck_number.ifBlank { "Assigned Truck" }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onOpenTrip() },
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.cardColors(containerColor = CargoCard),
        border = BorderStroke(1.dp, CargoPrimary.copy(alpha = 0.45f))
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Badge(
                    containerColor = CargoPrimary.copy(alpha = 0.2f),
                    contentColor = CargoPrimary
                ) {
                    Text("ACTIVE TRIP · " + trip.trip_id, fontWeight = FontWeight.Bold, modifier = Modifier.padding(4.dp))
                }

                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = CargoEmerald.copy(alpha = 0.15f),
                    border = androidx.compose.foundation.BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.3f))
                ) {
                    Text(
                        text = trip.status.uppercase(),
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        color = CargoEmerald,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
            }

            // PROMINENT ASSIGNED TRUCK BADGE
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = Color(0xFF0F172A),
                border = androidx.compose.foundation.BorderStroke(1.dp, CargoAmber.copy(alpha = 0.4f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Default.LocalShipping, contentDescription = "Truck", tint = CargoAmber, modifier = Modifier.size(20.dp))
                    Column {
                        Text("ASSIGNED TRUCK NUMBER", fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, color = CargoAmber, letterSpacing = 0.5.sp)
                        Text(
                            text = displayTruckNumber + " • Ashok Leyland 32 FT SXL (6 Wheeler)",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 13.sp,
                            color = Color.White
                        )
                    }
                }
            }

            Column {
                Text(
                    text = trip.route,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White
                )
                if (trip.client_name.isNotBlank()) {
                    Text(
                        text = "Customer: " + trip.client_name,
                        style = MaterialTheme.typography.bodyMedium,
                        color = Color(0xFF94A3B8)
                    )
                }
            }

            HorizontalDivider(color = Color(0xFF334155))

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("📍 PICKUP", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B), fontWeight = FontWeight.Bold)
                    Text(trip.pickup_address.ifBlank { "Designated Loading Yard" }, color = Color.White, style = MaterialTheme.typography.bodyMedium, maxLines = 2)
                }
                Icon(Icons.Default.ArrowForward, contentDescription = "To", tint = CargoPrimary)
                Column(modifier = Modifier.weight(1f)) {
                    Text("🏁 DESTINATION", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B), fontWeight = FontWeight.Bold)
                    Text(trip.destination_address.ifBlank { "Delivery Hub" }, color = Color.White, style = MaterialTheme.typography.bodyMedium, maxLines = 2)
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Button(
                    onClick = onUploadPod,
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                ) {
                    Icon(Icons.Default.CameraAlt, contentDescription = null, tint = Color.Black, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("UPLOAD POD", color = Color.Black, fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                }

                Button(
                    onClick = onOpenTrip,
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary)
                ) {
                    Text("OPEN TRIP", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    Spacer(modifier = Modifier.width(4.dp))
                    Icon(Icons.Default.ChevronRight, contentDescription = "Go", modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@Composable
fun NoActiveTripCard(
    truckNumber: String,
    onRefresh: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155))
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .background(CargoPrimary.copy(alpha = 0.15f), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Default.LocalShipping, contentDescription = "Truck", tint = CargoPrimary, modifier = Modifier.size(32.dp))
            }

            Text("No Active Trip Assigned", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White)
            
            Text(
                text = "Vehicle " + truckNumber + " is currently in Available status. Swipe down or tap refresh to check for new waybills from Central Dispatch.",
                color = Color(0xFF94A3B8),
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                fontSize = 13.sp,
                lineHeight = 18.sp
            )

            OutlinedButton(
                onClick = onRefresh,
                shape = RoundedCornerShape(10.dp),
                border = androidx.compose.foundation.BorderStroke(1.dp, CargoPrimary)
            ) {
                Icon(Icons.Default.Refresh, contentDescription = "Sync", tint = CargoPrimary, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Refresh Dispatch Status", color = CargoPrimary, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
fun QuickActionCard(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String,
    accentColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable { onClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF334155))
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
                    .size(42.dp)
                    .background(accentColor.copy(alpha = 0.2f), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = title, tint = accentColor, modifier = Modifier.size(22.dp))
            }
            Column {
                Text(text = title, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 14.sp)
                Text(text = subtitle, color = Color(0xFF94A3B8), fontSize = 11.sp)
            }
        }
    }
}