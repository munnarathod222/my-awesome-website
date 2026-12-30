package com.example.jaibhavanicargo.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val JbcDarkColorScheme = darkColorScheme(
    primary = CargoPrimary,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF1D4ED8),
    onPrimaryContainer = Color.White,
    secondary = CargoEmerald,
    onSecondary = Color.White,
    tertiary = CargoAmber,
    onTertiary = Color(0xFF090E1A),
    background = CargoNavy,
    onBackground = CargoTextPrimary,
    surface = CargoSurface,
    onSurface = CargoTextPrimary,
    surfaceVariant = CargoCard,
    onSurfaceVariant = CargoTextSecondary,
    outline = CargoBorder,
    error = CargoRose,
    onError = Color.White
)

@Composable
fun JaiBhavaniCargoTheme(
    darkTheme: Boolean = true,
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = JbcDarkColorScheme,
        typography = Typography,
        content = content
    )
}
