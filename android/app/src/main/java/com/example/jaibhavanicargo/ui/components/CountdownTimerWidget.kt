package com.example.jaibhavanicargo.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Alarm
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.theme.*
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.abs

@Composable
fun CountdownTimerWidget(
    reportingTimeStr: String = "",
    modifier: Modifier = Modifier
) {
    val targetMillis = remember(reportingTimeStr) { parseTargetMillis(reportingTimeStr) }
    var nowMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }

    LaunchedEffect(Unit) {
        while (true) {
            nowMillis = System.currentTimeMillis()
            delay(1000L)
        }
    }

    val diffSeconds = if (targetMillis != null) (targetMillis - nowMillis) / 1000L else null
    val isOverdue = diffSeconds != null && diffSeconds < 0L
    val absSeconds = if (diffSeconds != null) abs(diffSeconds) else 0L

    val hours = absSeconds / 3600L
    val minutes = (absSeconds % 3600L) / 60L
    val seconds = absSeconds % 60L
    val timeFormatted = String.format(Locale.US, "%02d:%02d:%02d", hours, minutes, seconds)

    val accent = when {
        diffSeconds == null -> CargoPrimaryLight
        isOverdue -> CargoRose
        else -> CargoAmber
    }

    val displayLabel = if (reportingTimeStr.isBlank()) "DISPATCH ACTIVE" else "REPORTING: $reportingTimeStr"
    val statusText = when {
        diffSeconds == null -> "No ETA set"
        isOverdue -> "Overdue by"
        else -> "Time Remaining"
    }

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = accent.copy(alpha = 0.12f)),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.45f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(accent.copy(alpha = 0.2f), shape = RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = if (isOverdue) Icons.Default.Warning else Icons.Default.Alarm,
                        contentDescription = "Clock",
                        tint = accent,
                        modifier = Modifier.size(22.dp)
                    )
                }

                Column {
                    Text(
                        text = displayLabel,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = CargoTextMuted,
                        maxLines = 1
                    )
                    Text(
                        text = statusText,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Bold,
                        color = CargoTextPrimary
                    )
                }
            }

            if (diffSeconds != null) {
                Box(
                    modifier = Modifier
                        .background(Color.Black.copy(alpha = 0.45f), shape = RoundedCornerShape(10.dp))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = timeFormatted,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        color = accent
                    )
                }
            }
        }
    }
}

private fun parseTargetMillis(raw: String): Long? {
    val s = raw.trim()
    if (s.isBlank()) return null

    // 1. Full date-time formats first
    val dateTimePatterns = listOf(
        "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
        "yyyy-MM-dd'T'HH:mm:ss",
        "yyyy-MM-dd HH:mm:ss",
        "yyyy-MM-dd HH:mm",
        "dd MMM yyyy, hh:mm a",
        "dd MMM yyyy hh:mm a",
        "dd-MM-yyyy hh:mm a"
    )
    for (pattern in dateTimePatterns) {
        try {
            val sdf = SimpleDateFormat(pattern, Locale.US).apply { isLenient = true }
            val parsed: Date? = sdf.parse(s)
            if (parsed != null) return parsed.time
        } catch (_: Exception) {}
    }

    // 2. Time-only formats (e.g. "08:30 AM", "14:00") -> anchor to today
    return try {
        val parts = s.split(" ")
        val timeParts = parts[0].split(":")
        var hour = timeParts[0].toInt()
        val min = if (timeParts.size > 1) timeParts[1].toInt() else 0
        if (parts.size > 1) {
            val ampm = parts[1].uppercase(Locale.US)
            if (ampm == "PM" && hour < 12) hour += 12
            if (ampm == "AM" && hour == 12) hour = 0
        }
        Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, min)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis
    } catch (_: Exception) {
        null
    }
}
