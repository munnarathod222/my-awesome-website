package com.example.jaibhavanicargo.ui.components

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.SubcomposeAsyncImage
import coil.request.ImageRequest
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

data class DocumentDetails(
    val title: String,
    val docNumber: String,
    val issuer: String,
    val holderOrVehicle: String,
    val validity: String,
    val category: String,
    val keyAttributes: Map<String, String>,
    val verifiedBadge: String = "VERIFIED RECORD",
    val fileUrl: String? = null,
    val fileUrls: List<String> = emptyList()
)

private fun normalizeDocUrl(raw: String?): String {
    val trimmed = (raw ?: "").trim()
    if (trimmed.isBlank()) return ""
    return when {
        trimmed.startsWith("http://127.0.0.1:8090") ->
            trimmed.replace("http://127.0.0.1:8090", "https://www.jaibhavanicargo.com")
        trimmed.startsWith("/api/files/") -> "https://www.jaibhavanicargo.com$trimmed"
        else -> trimmed
    }
}

// Shared OkHttpClient for fast connection reuse across document previews
private val sharedDocHttpClient: OkHttpClient by lazy {
    OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()
}

private suspend fun renderPdfPages(
    cacheDir: File,
    url: String,
    onFirstPageReady: (Bitmap) -> Unit = {}
): Result<List<Bitmap>> = withContext(Dispatchers.IO) {
    try {
        val safeName = "doc_${url.hashCode()}.pdf"
        val file = File(cacheDir, safeName)
        if (!file.exists() || file.length() == 0L) {
            val req = Request.Builder().url(url).build()
            sharedDocHttpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext Result.failure(Exception("HTTP ${resp.code}"))
                val bytes = resp.body?.bytes() ?: return@withContext Result.failure(Exception("Empty PDF"))
                file.writeBytes(bytes)
            }
        }
        val bitmaps = mutableListOf<Bitmap>()
        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
            PdfRenderer(pfd).use { renderer ->
                val count = renderer.pageCount.coerceAtMost(6)
                for (i in 0 until count) {
                    renderer.openPage(i).use { page ->
                        val scale = minOf(1.5f, 1100f / page.width.toFloat(), 1600f / page.height.toFloat())
                        val w = (page.width * scale).toInt().coerceAtLeast(1)
                        val h = (page.height * scale).toInt().coerceAtLeast(1)
                        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                        bmp.eraseColor(android.graphics.Color.WHITE)
                        page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                        bitmaps.add(bmp)
                        if (i == 0) {
                            withContext(Dispatchers.Main) { onFirstPageReady(bmp) }
                        }
                    }
                }
            }
        }
        Result.success(bitmaps)
    } catch (e: Exception) {
        Result.failure(e)
    }
}

@Composable
fun DocumentPreviewModal(
    doc: DocumentDetails,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val allUrls = remember(doc.fileUrl, doc.fileUrls) {
        val merged = (doc.fileUrls + listOfNotNull(doc.fileUrl))
            .map { normalizeDocUrl(it) }
            .filter { it.isNotBlank() }
            .distinct()
        merged
    }

    var selectedTab by remember { mutableStateOf(0) }
    var selectedFileIdx by remember { mutableIntStateOf(0) }
    val activeUrl = allUrls.getOrNull(selectedFileIdx) ?: ""
    val isPdf = remember(activeUrl) { activeUrl.substringBefore("?").endsWith(".pdf", ignoreCase = true) }

    var pdfPages by remember(activeUrl) { mutableStateOf<List<Bitmap>>(emptyList()) }
    var pdfLoading by remember(activeUrl) { mutableStateOf(false) }
    var pdfError by remember(activeUrl) { mutableStateOf<String?>(null) }

    LaunchedEffect(activeUrl, isPdf) {
        if (isPdf && activeUrl.isNotBlank()) {
            pdfLoading = true
            pdfError = null
            renderPdfPages(context.cacheDir, activeUrl) { firstPage ->
                pdfPages = listOf(firstPage)
                pdfLoading = false
            }
                .onSuccess { pdfPages = it }
                .onFailure { pdfError = it.message ?: "Could not render PDF" }
            pdfLoading = false
        } else {
            pdfPages = emptyList()
            pdfError = null
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Card(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.88f),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = CargoSurface),
            border = BorderStroke(1.dp, CargoBorder)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Default.Verified, contentDescription = null, tint = CargoEmerald, modifier = Modifier.size(20.dp))
                        Column {
                            Text(doc.verifiedBadge, fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoEmerald)
                            Text(doc.title, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = CargoTextPrimary, maxLines = 1)
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = CargoTextPrimary)
                    }
                }

                // Tabs
                SecondaryTabRow(
                    selectedTabIndex = selectedTab,
                    containerColor = CargoCard,
                    contentColor = CargoTextPrimary
                ) {
                    Tab(
                        selected = selectedTab == 0,
                        onClick = { selectedTab = 0 },
                        text = { Text("Original Scan", fontWeight = FontWeight.Bold, color = if (selectedTab == 0) CargoPrimaryLight else CargoTextMuted) }
                    )
                    Tab(
                        selected = selectedTab == 1,
                        onClick = { selectedTab = 1 },
                        text = { Text("Details", fontWeight = FontWeight.Bold, color = if (selectedTab == 1) CargoEmerald else CargoTextMuted) }
                    )
                }

                // Front / Back / Page switcher when document has multiple uploaded files
                if (selectedTab == 0 && allUrls.size > 1) {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        itemsIndexed(allUrls) { idx, _ ->
                            val label = when {
                                allUrls.size == 2 && idx == 0 -> "Front"
                                allUrls.size == 2 && idx == 1 -> "Back"
                                else -> "Page ${idx + 1}"
                            }
                            val selected = idx == selectedFileIdx
                            Surface(
                                shape = RoundedCornerShape(999.dp),
                                color = if (selected) CargoPrimary else CargoCard,
                                border = BorderStroke(1.dp, if (selected) CargoPrimaryLight else CargoBorder),
                                modifier = Modifier.clickable { selectedFileIdx = idx }
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) Color.White else CargoTextSecondary,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                                )
                            }
                        }
                    }
                }

                if (selectedTab == 0) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(Color(0xFF020617))
                            .border(1.dp, CargoBorder, RoundedCornerShape(16.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        when {
                            activeUrl.isBlank() -> {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                    modifier = Modifier.padding(24.dp)
                                ) {
                                    Icon(Icons.Default.InsertDriveFile, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(44.dp))
                                    Text("No file attached yet", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                                    Text("Upload a scan on the website to preview it here.", color = CargoTextMuted, fontSize = 12.sp, textAlign = TextAlign.Center)
                                }
                            }
                            isPdf -> {
                                when {
                                    pdfLoading -> {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            CircularProgressIndicator(color = CargoPrimaryLight)
                                            Text("Rendering PDF document...", color = CargoTextMuted, fontSize = 12.sp)
                                        }
                                    }
                                    pdfPages.isNotEmpty() -> {
                                        Column(
                                            modifier = Modifier
                                                .fillMaxSize()
                                                .verticalScroll(rememberScrollState())
                                                .padding(8.dp),
                                            verticalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            pdfPages.forEachIndexed { idx, bmp ->
                                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Text(
                                                        text = "Page ${idx + 1} of ${pdfPages.size}",
                                                        color = CargoTextMuted,
                                                        fontSize = 10.sp,
                                                        fontWeight = FontWeight.Bold
                                                    )
                                                    Image(
                                                        bitmap = bmp.asImageBitmap(),
                                                        contentDescription = "${doc.title} page ${idx + 1}",
                                                        modifier = Modifier
                                                            .fillMaxWidth()
                                                            .aspectRatio(bmp.width.toFloat() / bmp.height.toFloat())
                                                            .clip(RoundedCornerShape(8.dp)),
                                                        contentScale = ContentScale.Fit
                                                    )
                                                }
                                            }
                                        }
                                    }
                                    else -> {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(10.dp),
                                            modifier = Modifier.padding(24.dp)
                                        ) {
                                            Icon(Icons.Default.PictureAsPdf, contentDescription = null, tint = CargoRose, modifier = Modifier.size(44.dp))
                                            Text("Could not preview PDF inline", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                                            if (pdfError != null) {
                                                Text(pdfError ?: "", color = CargoTextMuted, fontSize = 11.sp, textAlign = TextAlign.Center)
                                            }
                                            Button(onClick = {
                                                try {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(activeUrl)))
                                                } catch (_: Exception) {
                                                    Toast.makeText(context, "No PDF viewer app found", Toast.LENGTH_SHORT).show()
                                                }
                                            }) {
                                                Text("Open PDF Externally")
                                            }
                                        }
                                    }
                                }
                            }
                            else -> {
                                val thumbUrl = if (activeUrl.contains("/api/files/") && !activeUrl.contains("thumb=")) {
                                    activeUrl + (if (activeUrl.contains("?")) "&" else "?") + "thumb=500x0"
                                } else activeUrl
                                SubcomposeAsyncImage(
                                    model = ImageRequest.Builder(context)
                                        .data(thumbUrl)
                                        .crossfade(true)
                                        .build(),
                                    contentDescription = doc.title,
                                    modifier = Modifier.fillMaxSize().padding(8.dp),
                                    contentScale = ContentScale.Fit,
                                    loading = {
                                        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                                            CircularProgressIndicator(color = CargoPrimaryLight)
                                        }
                                    },
                                    error = {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(8.dp),
                                            modifier = Modifier.padding(20.dp)
                                        ) {
                                            Icon(Icons.Default.BrokenImage, contentDescription = null, tint = CargoTextMuted, modifier = Modifier.size(40.dp))
                                            Text("Could not load preview", color = CargoTextPrimary, fontWeight = FontWeight.Bold)
                                            TextButton(onClick = {
                                                try {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(activeUrl)))
                                                } catch (_: Exception) {}
                                            }) {
                                                Text("Open in Browser", color = CargoPrimaryLight)
                                            }
                                        }
                                    }
                                )
                            }
                        }
                    }
                } else {
                    // Tab 1: Compliance Details
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState())
                            .background(CargoCard, RoundedCornerShape(16.dp))
                            .border(1.dp, CargoBorder, RoundedCornerShape(16.dp))
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(doc.category.uppercase(), fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = CargoPrimaryLight)
                        Text(doc.title, fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, color = CargoTextPrimary)
                        DetailRow("Document #", doc.docNumber.ifBlank { "—" }, mono = true)
                        DetailRow("Issuer", doc.issuer.ifBlank { "—" })
                        DetailRow("Holder / Vehicle", doc.holderOrVehicle.ifBlank { "—" })
                        DetailRow("Validity", doc.validity.ifBlank { "—" })
                        if (doc.keyAttributes.isNotEmpty()) {
                            HorizontalDivider(color = CargoBorder)
                            doc.keyAttributes.forEach { (k, v) ->
                                DetailRow(k, v)
                            }
                        }
                    }
                }

                // Bottom Action Bar
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (activeUrl.isNotBlank()) {
                        OutlinedButton(
                            onClick = {
                                try {
                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(activeUrl)))
                                } catch (_: Exception) {
                                    Toast.makeText(context, "Cannot open file externally", Toast.LENGTH_SHORT).show()
                                }
                            },
                            modifier = Modifier.weight(1f).height(46.dp),
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, CargoPrimaryLight)
                        ) {
                            Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, tint = CargoPrimaryLight, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Open Fullscreen", color = CargoPrimaryLight, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                    Button(
                        onClick = onDismiss,
                        modifier = Modifier.weight(1f).height(46.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = CargoEmerald)
                    ) {
                        Text("Close", color = Color.Black, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun DetailRow(label: String, value: String, mono: Boolean = false) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, color = CargoTextMuted, fontSize = 12.sp)
        Text(
            text = value,
            color = CargoTextPrimary,
            fontWeight = FontWeight.SemiBold,
            fontSize = 12.sp,
            fontFamily = if (mono) FontFamily.Monospace else FontFamily.Default,
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1f, fill = false).padding(start = 12.dp)
        )
    }
}
