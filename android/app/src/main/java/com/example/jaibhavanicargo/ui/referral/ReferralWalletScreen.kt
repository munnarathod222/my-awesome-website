package com.example.jaibhavanicargo.ui.referral

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.api.DriverApiClient
import com.example.jaibhavanicargo.data.models.ReferralWalletSummary
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.launch
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReferralWalletScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val apiClient = remember { DriverApiClient(context) }

    var summary by remember { mutableStateOf(ReferralWalletSummary()) }
    var isLoading by remember { mutableStateOf(true) }
    var isRefreshing by remember { mutableStateOf(false) }
    var showRedeemDialog by remember { mutableStateOf(false) }
    var redeemAmountInput by remember { mutableStateOf("") }
    var isSubmitting by remember { mutableStateOf(false) }

    fun loadData() {
        scope.launch {
            isRefreshing = true
            apiClient.getReferrals().onSuccess { summary = it }
            isLoading = false
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) { loadData() }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Refer & Earn Wallet", fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        PullToRefreshBox(
            isRefreshing = isRefreshing,
            onRefresh = { loadData() },
            modifier = Modifier.fillMaxSize().padding(padding)
        ) {
            if (isLoading) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = CargoPrimaryLight)
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                    contentPadding = PaddingValues(top = 8.dp, bottom = 32.dp)
                ) {
                    // 1. Hero Reward Wallet Card
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(22.dp),
                            colors = CardDefaults.cardColors(containerColor = Color.Transparent),
                            border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.5f))
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        Brush.linearGradient(listOf(Color(0xFF0A2E22), Color(0xFF0F172A)))
                                    )
                                    .padding(20.dp),
                                verticalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text("DRIVER REWARD WALLET", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoEmerald, letterSpacing = 0.8.sp)
                                    Icon(Icons.Default.AccountBalanceWallet, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(22.dp))
                                }

                                Text(
                                    text = "₹${String.format(Locale.US, "%,.0f", summary.available)}",
                                    fontSize = 36.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontFamily = FontFamily.Monospace,
                                    color = CargoTextPrimary
                                )
                                Text("Available to redeem in next salary", fontSize = 12.sp, color = CargoTextMuted)

                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    WalletMiniStat("Pending", "₹${summary.pending.toInt()}", CargoAmber)
                                    WalletMiniStat("Total Earned", "₹${summary.total_earned.toInt()}", CargoPrimaryLight)
                                    WalletMiniStat("Redeemed", "₹${summary.redeemed.toInt()}", CargoEmerald)
                                }

                                Button(
                                    onClick = {
                                        redeemAmountInput = if (summary.available > 0) summary.available.toInt().toString() else ""
                                        showRedeemDialog = true
                                    },
                                    enabled = summary.available > 0.0,
                                    modifier = Modifier.fillMaxWidth().height(48.dp),
                                    shape = RoundedCornerShape(14.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                                ) {
                                    Text("REDEEM TO NEXT SALARY", color = Color.Black, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                                }
                            }
                        }
                    }

                    // 2. Referral Code & 1-Tap WhatsApp Share Card
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(18.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, CargoPrimary.copy(alpha = 0.4f))
                        ) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Text("EARN ₹${summary.bonus_per_referral.toInt()} PER DRIVER JOINING", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = CargoPrimaryLight)
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = CargoSurface,
                                    border = BorderStroke(1.dp, CargoBorder),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = summary.referral_code.ifBlank { "JBC-DRIVER" },
                                            fontSize = 18.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontFamily = FontFamily.Monospace,
                                            color = CargoAmber
                                        )
                                        TextButton(onClick = {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                            cm.setPrimaryClip(ClipData.newPlainText("Referral Code", summary.referral_code))
                                            Toast.makeText(context, "Referral code copied!", Toast.LENGTH_SHORT).show()
                                        }) {
                                            Icon(Icons.Default.ContentCopy, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Copy", color = CargoPrimaryLight, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }

                                Button(
                                    onClick = {
                                        val msg = "Join Jai Bhavani Cargo as an in-house fleet driver! Apply using my referral code ${summary.referral_code}: ${summary.share_url}"
                                        val url = "https://wa.me/?text=" + Uri.encode(msg)
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                    },
                                    modifier = Modifier.fillMaxWidth().height(46.dp),
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16A34A))
                                ) {
                                    Icon(Icons.Default.Share, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text("Share on WhatsApp", fontWeight = FontWeight.Bold, color = Color.White)
                                }
                            }
                        }
                    }

                    // 3. How It Works
                    item {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = CargoCard),
                            border = BorderStroke(1.dp, CargoBorder)
                        ) {
                            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("HOW IT WORKS", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextMuted)
                                Text("1. Share your referral link with experienced drivers.", color = CargoTextSecondary, fontSize = 12.sp)
                                Text("2. Friend completes KYC and joins Jai Bhavani Cargo.", color = CargoTextSecondary, fontSize = 12.sp)
                                Text("3. ₹${summary.bonus_per_referral.toInt()} bonus credits to your wallet — redeem straight in salary!", color = CargoEmerald, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }

                    // 4. Referral History
                    if (summary.referrals.isNotEmpty()) {
                        item { Text("YOUR REFERRALS (${summary.referrals.size})", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextMuted) }
                        items(summary.referrals, key = { it.id }) { ref ->
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, CargoBorder)
                            ) {
                                Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column {
                                        Text(ref.name, color = CargoTextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text(ref.date, color = CargoTextMuted, fontSize = 11.sp)
                                    }
                                    Surface(shape = RoundedCornerShape(6.dp), color = if (ref.credited) CargoEmerald.copy(alpha = 0.16f) else CargoAmber.copy(alpha = 0.16f)) {
                                        Text(
                                            text = if (ref.credited) "+₹${ref.reward_amount.toInt()} Credited" else "Pending",
                                            color = if (ref.credited) CargoEmerald else CargoAmber,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 5. Redemption History
                    if (summary.redemptions.isNotEmpty()) {
                        item { Text("SALARY REDEMPTIONS", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextMuted) }
                        items(summary.redemptions, key = { it.id }) { red ->
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, CargoBorder)
                            ) {
                                Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column {
                                        Text("₹${red.amount.toInt()} → Next Salary", color = CargoTextPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text(red.requested_at, color = CargoTextMuted, fontSize = 11.sp)
                                    }
                                    Text(red.status, color = CargoPrimaryLight, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showRedeemDialog) {
        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showRedeemDialog = false },
            containerColor = CargoSurface,
            title = { Text("Redeem to Next Salary", color = CargoTextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Available Balance: ₹${summary.available.toInt()}", color = CargoEmerald, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                    OutlinedTextField(
                        value = redeemAmountInput,
                        onValueChange = { redeemAmountInput = it.filter { c -> c.isDigit() } },
                        label = { Text("Amount (₹)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    enabled = !isSubmitting,
                    onClick = {
                        val amt = redeemAmountInput.toDoubleOrNull() ?: 0.0
                        if (amt <= 0 || amt > summary.available) {
                            Toast.makeText(context, "Enter an amount up to ₹${summary.available.toInt()}", Toast.LENGTH_SHORT).show()
                            return@Button
                        }
                        isSubmitting = true
                        scope.launch {
                            apiClient.redeemWalletToSalary(amt)
                                .onSuccess { msg ->
                                    showRedeemDialog = false
                                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    loadData()
                                }
                                .onFailure { err -> Toast.makeText(context, err.message ?: "Failed", Toast.LENGTH_LONG).show() }
                            isSubmitting = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                ) {
                    Text(if (isSubmitting) "Submitting..." else "Request Redemption", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showRedeemDialog = false }) { Text("Cancel", color = CargoTextSecondary) }
            }
        )
    }
}

@Composable
private fun WalletMiniStat(label: String, value: String, color: Color) {
    Column {
        Text(label, fontSize = 10.sp, color = CargoTextMuted)
        Text(value, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, fontFamily = FontFamily.Monospace, color = color)
    }
}
