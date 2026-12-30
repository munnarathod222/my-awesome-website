package com.example.jaibhavanicargo.ui.auth

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.local.AppLanguage
import com.example.jaibhavanicargo.data.local.LocalAppStrings
import com.example.jaibhavanicargo.data.models.DriverProfile
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(
    currentLanguage: AppLanguage,
    onLanguageChange: (AppLanguage) -> Unit,
    onLoginSuccess: (DriverProfile) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }
    val strings = LocalAppStrings.current

    var phoneInput by remember { mutableStateOf("") }
    var pinInput by remember { mutableStateOf("") }
    var pinVisible by remember { mutableStateOf(false) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFF0B1426), CargoNavy, Color(0xFF050811))
                )
            )
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 16.dp)
    ) {
        // Language Selector Pills (Top Right)
        Row(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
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
                        modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp)
                    )
                }
            }
        }

        // Main Auth Card
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.Center),
            shape = RoundedCornerShape(26.dp),
            colors = CardDefaults.cardColors(containerColor = CargoSurface),
            border = BorderStroke(1.dp, CargoBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(66.dp)
                        .background(
                            Brush.linearGradient(listOf(CargoPrimary, Color(0xFF1E40AF))),
                            RoundedCornerShape(20.dp)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.LocalShipping,
                        contentDescription = strings.appTitle,
                        tint = Color.White,
                        modifier = Modifier.size(34.dp)
                    )
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = strings.appTitle,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.ExtraBold,
                        color = CargoTextPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = strings.loginSubtitle,
                        style = MaterialTheme.typography.bodySmall,
                        color = CargoTextMuted,
                        textAlign = TextAlign.Center
                    )
                }

                Spacer(modifier = Modifier.height(4.dp))

                // 10-Digit Mobile Field
                OutlinedTextField(
                    value = phoneInput,
                    onValueChange = { raw ->
                        val digits = raw.filter { it.isDigit() }.take(10)
                        phoneInput = digits
                        errorMessage = null
                    },
                    label = { Text(strings.mobileLabel) },
                    placeholder = { Text(strings.mobilePlaceholder, color = CargoTextMuted) },
                    prefix = {
                        Text(
                            text = "+91 ",
                            color = CargoTextSecondary,
                            fontWeight = FontWeight.SemiBold
                        )
                    },
                    leadingIcon = {
                        Icon(Icons.Default.Phone, contentDescription = null, tint = CargoPrimaryLight)
                    },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = CargoPrimary,
                        unfocusedBorderColor = CargoBorder,
                        focusedTextColor = CargoTextPrimary,
                        unfocusedTextColor = CargoTextPrimary,
                        focusedContainerColor = CargoCard,
                        unfocusedContainerColor = CargoCard,
                        focusedLabelColor = CargoPrimaryLight,
                        unfocusedLabelColor = CargoTextMuted
                    )
                )

                // 4-Digit PIN Field
                OutlinedTextField(
                    value = pinInput,
                    onValueChange = { raw ->
                        val digits = raw.filter { it.isDigit() }.take(4)
                        pinInput = digits
                        errorMessage = null
                    },
                    label = { Text(strings.pinLabel) },
                    placeholder = { Text("••••", color = CargoTextMuted) },
                    leadingIcon = {
                        Icon(Icons.Default.Lock, contentDescription = null, tint = CargoAmber)
                    },
                    trailingIcon = {
                        IconButton(onClick = { pinVisible = !pinVisible }) {
                            Icon(
                                imageVector = if (pinVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                contentDescription = null,
                                tint = CargoTextMuted
                            )
                        }
                    },
                    visualTransformation = if (pinVisible) VisualTransformation.None else PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = CargoAmber,
                        unfocusedBorderColor = CargoBorder,
                        focusedTextColor = CargoTextPrimary,
                        unfocusedTextColor = CargoTextPrimary,
                        focusedContainerColor = CargoCard,
                        unfocusedContainerColor = CargoCard,
                        focusedLabelColor = CargoAmber,
                        unfocusedLabelColor = CargoTextMuted
                    )
                )

                // Visual 4-digit PIN indicators
                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    repeat(4) { idx ->
                        val filled = idx < pinInput.length
                        Box(
                            modifier = Modifier
                                .size(12.dp)
                                .background(
                                    color = if (filled) CargoAmber else CargoBorder,
                                    shape = RoundedCornerShape(999.dp)
                                )
                        )
                    }
                }

                // Helpful first-time hint
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = CargoPrimary.copy(alpha = 0.1f),
                    border = BorderStroke(1.dp, CargoPrimary.copy(alpha = 0.25f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = strings.loginHintDefaultPin,
                        style = MaterialTheme.typography.labelSmall,
                        color = CargoPrimaryLight,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
                    )
                }

                if (errorMessage != null) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = CargoRose.copy(alpha = 0.12f),
                        border = BorderStroke(1.dp, CargoRose.copy(alpha = 0.35f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = errorMessage ?: "",
                            color = Color(0xFFFDA4AF),
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Medium,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                        )
                    }
                }

                Button(
                    onClick = {
                        when {
                            phoneInput.length != 10 -> errorMessage = strings.errInvalidMobile
                            pinInput.length != 4 -> errorMessage = strings.errInvalidPin
                            else -> {
                                isLoading = true
                                errorMessage = null
                                scope.launch {
                                    val result = apiClient.login(phoneInput, pinInput)
                                    isLoading = false
                                    result.onSuccess { driver ->
                                        Toast.makeText(context, "Welcome, ${driver.name}", Toast.LENGTH_SHORT).show()
                                        onLoginSuccess(driver)
                                    }.onFailure { err ->
                                        errorMessage = err.message ?: "Authentication failed."
                                    }
                                }
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = CargoPrimary),
                    enabled = !isLoading
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.size(22.dp), strokeWidth = 2.5.dp)
                    } else {
                        Text(
                            text = strings.loginButton,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            letterSpacing = 0.6.sp
                        )
                    }
                }

                Text(
                    text = strings.loginFooter,
                    style = MaterialTheme.typography.labelSmall,
                    color = CargoTextMuted,
                    textAlign = TextAlign.Center,
                    lineHeight = 16.sp
                )
            }
        }
    }
}
