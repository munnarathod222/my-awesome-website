package com.example.jaibhavanicargo.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.SubcomposeAsyncImage
import coil.request.ImageRequest
import com.example.jaibhavanicargo.theme.CargoBorder
import com.example.jaibhavanicargo.theme.CargoPrimary

/**
 * Displays the driver's real uploaded photo from the website's Employee Hub.
 * Falls back cleanly to crisp initials only when no photo URL is uploaded.
 */
@Composable
fun DriverAvatar(
    name: String,
    avatarUrl: String,
    size: Dp = 48.dp,
    fontSize: TextUnit = 18.sp,
    borderColor: Color = CargoBorder,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val initials = name.trim().split(" ")
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")
        .ifBlank { "DR" }

    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(CargoPrimary)
            .border(1.dp, borderColor, CircleShape),
        contentAlignment = Alignment.Center
    ) {
        if (avatarUrl.isNotBlank()) {
            SubcomposeAsyncImage(
                model = ImageRequest.Builder(context)
                    .data(avatarUrl)
                    .crossfade(true)
                    .build(),
                contentDescription = name,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
                loading = {
                    Text(initials, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = fontSize)
                },
                error = {
                    Text(initials, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = fontSize)
                }
            )
        } else {
            Text(initials, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = fontSize)
        }
    }
}
