package com.example.jaibhavanicargo.ui.documents

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.models.EmployeeDocItem
import com.example.jaibhavanicargo.theme.*
import com.example.jaibhavanicargo.ui.components.DocumentDetails
import com.example.jaibhavanicargo.ui.components.DocumentPreviewModal
import com.example.jaibhavanicargo.ui.components.DriverAvatar
import kotlinx.coroutines.launch

/**
 * Displays ONLY real documents uploaded in the website's Employee Docs / profile fields.
 * ZERO hardcoded dummy documents, ZERO mismatched truck RC images.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DriverDocsScreen(
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val sessionManager = remember { DriverSessionManager(context) }
    val apiClient = remember { DriverApiClient(context) }
    val scope = rememberCoroutineScope()

    val profile = remember { sessionManager.getDriverProfile() }
    val docs = remember { mutableStateListOf<EmployeeDocItem>() }
    var isLoading by remember { mutableStateOf(true) }
    var isRefreshing by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var previewDoc by remember { mutableStateOf<DocumentDetails?>(null) }

    fun loadDocs() {
        scope.launch {
            isRefreshing = true
            errorMessage = null
            apiClient.getDriverDocs()
                .onSuccess { list ->
                    docs.clear()
                    docs.addAll(list)
                }
                .onFailure {
                    errorMessage = "Could not load employee documents. Pull down to retry."
                }
            isLoading = false
            isRefreshing = false
        }
    }

    LaunchedEffect(Unit) {
        loadDocs()
    }

    Scaffold(
        containerColor = CargoNavy,
        topBar = {
            TopAppBar(
                title = { Text("Driver & Employee Docs", fontWeight = FontWeight.Bold, color = CargoTextPrimary) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = CargoTextPrimary)
                    }
                },
                actions = {
                    IconButton(onClick = { loadDocs() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = CargoTextPrimary)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CargoNavy)
            )
        }
    ) { padding ->
        PullToRefreshBox(
            isRefreshing = isRefreshing,
            onRefresh = { loadDocs() },
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(top = 8.dp, bottom = 24.dp)
            ) {
                item {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = CargoCard),
                        border = BorderStroke(1.dp, CargoEmerald.copy(alpha = 0.35f))
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            DriverAvatar(
                                name = profile.name,
                                avatarUrl = profile.avatar_url,
                                size = 50.dp,
                                fontSize = 18.sp,
                                borderColor = CargoEmerald.copy(alpha = 0.5f)
                            )
                            Column {
                                Text(profile.name.ifBlank { "Driver" }, fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextPrimary)
                                Text(
                                    text = "${profile.contact} • ${profile.assigned_truck.ifBlank { "No truck assigned" }}",
                                    fontSize = 11.sp,
                                    color = CargoTextMuted
                                )
                            }
                        }
                    }
                }

                when {
                    isLoading -> {
                        item {
                            Box(Modifier.fillMaxWidth().padding(40.dp), contentAlignment = Alignment.Center) {
                                CircularProgressIndicator(color = CargoPrimary)
                            }
                        }
                    }
                    errorMessage != null && docs.isEmpty() -> {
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
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(errorMessage ?: "", color = CargoTextMuted, textAlign = TextAlign.Center)
                                    Button(onClick = { loadDocs() }) { Text("Retry") }
                                }
                            }
                        }
                    }
                    docs.isEmpty() -> {
                        item {
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, CargoBorder)
                            ) {
                                Column(
                                    modifier = Modifier.fillMaxWidth().padding(28.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Icon(Icons.Default.FolderOpen, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(44.dp))
                                    Text("No employee documents uploaded yet", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                                    Text(
                                        text = "Documents uploaded in Employee Docs on the website (Driving License, Aadhaar, PAN, etc.) will appear here automatically.",
                                        color = CargoTextMuted,
                                        fontSize = 12.sp,
                                        textAlign = TextAlign.Center
                                    )
                                }
                            }
                        }
                    }
                    else -> {
                        items(docs, key = { it.id }) { doc ->
                            val hasPreview = doc.file_urls.isNotEmpty()
                            val icon = when {
                                doc.document_type.contains("license", true) -> Icons.Default.Badge
                                doc.document_type.contains("aadhaar", true) -> Icons.Default.Fingerprint
                                doc.document_type.contains("pan", true) -> Icons.Default.CreditCard
                                else -> Icons.Default.Description
                            }
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        previewDoc = DocumentDetails(
                                            title = doc.title,
                                            docNumber = doc.document_number.ifBlank { "—" },
                                            issuer = "Jai Bhavani Cargo Employee Registry",
                                            holderOrVehicle = profile.name.ifBlank { "Driver" },
                                            validity = listOfNotNull(
                                                doc.issue_date.takeIf { it.isNotBlank() },
                                                doc.expiry_date.takeIf { it.isNotBlank() }
                                            ).joinToString(" to ").ifBlank { "—" },
                                            category = doc.document_type,
                                            keyAttributes = buildMap {
                                                if (doc.document_number.isNotBlank()) put("Document #", doc.document_number)
                                                if (doc.status.isNotBlank()) put("Status", doc.status)
                                                if (doc.notes.isNotBlank()) put("Notes", doc.notes)
                                            },
                                            fileUrl = doc.file_urls.firstOrNull(),
                                            fileUrls = doc.file_urls
                                        )
                                    },
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = CargoCard),
                                border = BorderStroke(1.dp, if (hasPreview) CargoEmerald.copy(alpha = 0.4f) else CargoBorder)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    Box(
                                        modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(CargoPrimary.copy(alpha = 0.16f)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(icon, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(22.dp))
                                    }
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Text(doc.title, color = CargoTextPrimary, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                        if (doc.document_number.isNotBlank() && doc.document_number != "N/A") {
                                            Text(doc.document_number, color = CargoAmber, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                                        }
                                        Text(
                                            text = if (hasPreview) "${doc.file_urls.size} file(s) • Tap to preview" else "No file attached yet",
                                            color = if (hasPreview) CargoEmerald else CargoTextMuted,
                                            fontSize = 11.sp
                                        )
                                    }
                                    Icon(Icons.Default.ChevronRight, contentDescription = null, tint = CargoTextMuted)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    previewDoc?.let { details ->
        DocumentPreviewModal(doc = details, onDismiss = { previewDoc = null })
    }
}
