package com.example.jaibhavanicargo.ui.notifications

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.models.AppNotification
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationCenterScreen(
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val apiClient = remember { DriverApiClient(context) }
    val scope = rememberCoroutineScope()

    val notifications = remember { mutableStateListOf<AppNotification>() }
    var isLoading by remember { mutableStateOf(true) }
    var isRefreshing by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    fun loadNotifications() {
        scope.launch {
            isRefreshing = true
            errorMessage = null
            apiClient.getNotifications()
                .onSuccess { list ->
                    notifications.clear()
                    notifications.addAll(list)
                }
                .onFailure {
                    errorMessage = "Could not load live notifications. Pull down to retry."
                }
            isLoading = false
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        loadNotifications()
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Notifications", fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                actions = {
                    if (notifications.isNotEmpty()) {
                        TextButton(onClick = {
                            notifications.indices.forEach { idx ->
                                notifications[idx] = notifications[idx].copy(isUnread = false)
                            }
                        }) {
                            Text("Mark read", color = CargoPrimaryLight, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        PullToRefreshBox(
            isRefreshing = isRefreshing,
            onRefresh = { loadNotifications() },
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
                errorMessage != null && notifications.isEmpty() -> {
                    Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Icon(Icons.Default.CloudOff, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(44.dp))
                            Text(errorMessage ?: "", color = CargoTextMuted, textAlign = TextAlign.Center)
                            Button(onClick = { loadNotifications() }) { Text("Retry") }
                        }
                    }
                }
                notifications.isEmpty() -> {
                    Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.NotificationsNone, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(48.dp))
                            Text("No notifications yet", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                            Text("New trips, advances, and maintenance updates from the website will appear here.", color = CargoTextMuted, fontSize = 12.sp, textAlign = TextAlign.Center)
                        }
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        contentPadding = PaddingValues(vertical = 12.dp)
                    ) {
                        items(notifications, key = { it.id }) { notif ->
                            val icon = when (notif.category) {
                                "TRIP" -> Icons.Default.LocalShipping
                                "SALARY" -> Icons.Default.CurrencyRupee
                                "MAINTENANCE" -> Icons.Default.Build
                                else -> Icons.Default.Notifications
                            }
                            val iconTint = when (notif.category) {
                                "TRIP" -> CargoEmerald
                                "SALARY" -> CargoPrimaryLight
                                "MAINTENANCE" -> CargoAmber
                                else -> CargoTextSecondary
                            }

                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, if (notif.isUnread) iconTint.copy(alpha = 0.5f) else CargoBorder)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(40.dp)
                                            .clip(CircleShape)
                                            .background(iconTint.copy(alpha = 0.16f)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(20.dp))
                                    }
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(notif.title, color = CargoTextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp, modifier = Modifier.weight(1f))
                                            if (notif.timeAgo.isNotBlank()) {
                                                Text(notif.timeAgo, color = CargoTextMuted, fontSize = 10.sp)
                                            }
                                        }
                                        Text(notif.message, color = CargoTextSecondary, fontSize = 12.sp)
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
