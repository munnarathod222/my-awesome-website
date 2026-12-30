package com.example.jaibhavanicargo.ui.profile

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.*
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
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DriverProfileScreen(
    currentLanguage: AppLanguage = AppLanguage.ENGLISH,
    onLanguageChange: (AppLanguage) -> Unit = {},
    onNavigateToVehicleDetails: () -> Unit = {},
    onNavigateToDriverDocs: () -> Unit = {},
    onBack: () -> Unit,
    onLogout: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }
    val sessionManager = remember { DriverSessionManager(context) }
    val strings = LocalAppStrings.current
    val profile = remember { sessionManager.getDriverProfile() }

    var showChangePinDialog by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text(strings.navProfile, fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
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
                .verticalScroll(rememberScrollState())
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(76.dp)
                    .clip(CircleShape)
                    .background(CargoPrimary),
                contentAlignment = Alignment.Center
            ) {
                val initials = profile.name.trim().split(" ")
                    .mapNotNull { it.firstOrNull()?.uppercaseChar() }
                    .take(2).joinToString("").ifBlank { "DR" }
                Text(initials, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 26.sp)
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(profile.name.ifBlank { "Driver" }, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = CargoTextPrimary)
                Text(profile.position.ifBlank { "In-House Fleet Driver" }, color = CargoAmber, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }

            // Identity Card (no hardcoded salary/truck)
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = CargoCard),
                border = BorderStroke(1.dp, CargoBorder)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("DRIVER IDENTITY", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = CargoTextMuted)
                    ProfileRow("Mobile", profile.contact.ifBlank { "—" })
                    ProfileRow(strings.assignedVehicle, profile.assigned_truck.ifBlank { strings.noVehicleAssigned })
                    if (profile.license_number.isNotBlank()) {
                        ProfileRow("License", profile.license_number)
                    }
                    ProfileRow("Status", "In-House Fleet (Active)")
                }
            }

            // Language Selector Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = CargoCard),
                border = BorderStroke(1.dp, CargoBorder)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.Language, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(18.dp))
                        Text(strings.languageLabel, color = CargoTextPrimary, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        AppLanguage.entries.forEach { lang ->
                            val selected = lang == currentLanguage
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (selected) CargoPrimary else CargoSurface,
                                border = BorderStroke(1.dp, if (selected) CargoPrimaryLight else CargoBorder),
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable { onLanguageChange(lang) }
                            ) {
                                Text(
                                    text = lang.nativeLabel,
                                    color = if (selected) Color.White else CargoTextSecondary,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(vertical = 10.dp).wrapContentWidth(Alignment.CenterHorizontally)
                                )
                            }
                        }
                    }
                }
            }

            // Security & Quick Links
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = CargoCard),
                border = BorderStroke(1.dp, CargoBorder)
            ) {
                Column {
                    ProfileActionRow(
                        icon = Icons.Default.Lock,
                        iconTint = CargoAmber,
                        title = strings.changePinTitle,
                        subtitle = if (sessionManager.isPinDefault()) "Using default PIN" else "Update your 4-digit login PIN",
                        onClick = { showChangePinDialog = true }
                    )
                    HorizontalDivider(color = CargoBorder)
                    ProfileActionRow(
                        icon = Icons.Default.LocalShipping,
                        iconTint = CargoPrimaryLight,
                        title = strings.quickTruck,
                        subtitle = profile.assigned_truck.ifBlank { strings.noVehicleAssigned },
                        onClick = onNavigateToVehicleDetails
                    )
                    HorizontalDivider(color = CargoBorder)
                    ProfileActionRow(
                        icon = Icons.Default.Badge,
                        iconTint = CargoEmerald,
                        title = strings.quickDocs,
                        subtitle = strings.quickDocsSub,
                        onClick = onNavigateToDriverDocs
                    )
                }
            }

            Button(
                onClick = {
                    sessionManager.clearSession()
                    onLogout()
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = CargoRose.copy(alpha = 0.16f)),
                border = BorderStroke(1.dp, CargoRose)
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = CargoRose)
                Spacer(modifier = Modifier.width(8.dp))
                Text(strings.signOut.uppercase(), color = CargoRose, fontWeight = FontWeight.Bold)
            }
        }
    }

    if (showChangePinDialog) {
        var currentPinInput by remember { mutableStateOf("") }
        var newPinInput by remember { mutableStateOf("") }
        var saving by remember { mutableStateOf(false) }
        var error by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { if (!saving) showChangePinDialog = false },
            containerColor = CargoSurface,
            title = { Text(strings.changePinTitle, color = CargoTextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = currentPinInput,
                        onValueChange = { currentPinInput = it.filter { c -> c.isDigit() }.take(4); error = null },
                        label = { Text(strings.currentPinLabel) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = newPinInput,
                        onValueChange = { newPinInput = it.filter { c -> c.isDigit() }.take(4); error = null },
                        label = { Text(strings.newPinLabel) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (error != null) {
                        Text(error ?: "", color = CargoRose, style = MaterialTheme.typography.bodySmall)
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !saving,
                    onClick = {
                        if (currentPinInput.length != 4 || newPinInput.length != 4) {
                            error = strings.errInvalidPin
                            return@Button
                        }
                        saving = true
                        scope.launch {
                            apiClient.changePin(currentPinInput, newPinInput)
                                .onSuccess { msg ->
                                    showChangePinDialog = false
                                    Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
                                }
                                .onFailure { err -> error = err.message ?: "Failed to update PIN" }
                            saving = false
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
private fun ProfileActionRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    iconTint: Color,
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(20.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, color = CargoTextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
            Text(subtitle, color = CargoTextMuted, fontSize = 11.sp)
        }
        Icon(Icons.Default.ChevronRight, contentDescription = null, tint = CargoTextMuted)
    }
}

@Composable
fun ProfileRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, color = CargoTextMuted, fontSize = 13.sp)
        Text(value, color = CargoTextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
    }
}
