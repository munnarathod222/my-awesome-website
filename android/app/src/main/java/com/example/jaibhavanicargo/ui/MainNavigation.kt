package com.example.jaibhavanicargo.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.jaibhavanicargo.data.local.DriverSessionManager
import com.example.jaibhavanicargo.data.local.LocalAppStrings
import com.example.jaibhavanicargo.data.local.stringsFor
import com.example.jaibhavanicargo.data.models.TripDetail
import com.example.jaibhavanicargo.theme.*
import com.example.jaibhavanicargo.ui.attendance.AttendanceSalaryScreen
import com.example.jaibhavanicargo.ui.auth.LoginScreen
import com.example.jaibhavanicargo.ui.dashboard.DriverHomeScreen
import com.example.jaibhavanicargo.ui.documents.DriverDocsScreen
import com.example.jaibhavanicargo.ui.fuel.FuelLogScreen
import com.example.jaibhavanicargo.ui.history.TripHistoryScreen
import com.example.jaibhavanicargo.ui.inspection.VehicleInspectionScreen
import com.example.jaibhavanicargo.ui.notifications.NotificationCenterScreen
import com.example.jaibhavanicargo.ui.profile.DriverProfileScreen
import com.example.jaibhavanicargo.ui.referral.ReferralWalletScreen
import com.example.jaibhavanicargo.ui.schedule.DriverScheduleScreen
import com.example.jaibhavanicargo.ui.trip.TripDetailsScreen
import com.example.jaibhavanicargo.ui.vehicle.VehicleDetailsScreen

enum class AppScreen {
    LOGIN,
    DASHBOARD,
    TRIP_DETAILS,
    TRIP_HISTORY,
    PROFILE,
    VEHICLE_DETAILS,
    DRIVER_DOCS,
    ATTENDANCE_SALARY,
    INSPECTION_COMPLAINTS,
    SCHEDULE,
    NOTIFICATIONS,
    FUEL_LOG,
    REFERRAL_WALLET
}

private data class BottomTab(
    val screen: AppScreen,
    val icon: ImageVector,
    val label: String
)

@Composable
fun MainNavigation() {
    val context = LocalContext.current
    val sessionManager = remember { DriverSessionManager(context) }

    var currentLanguage by remember { mutableStateOf(sessionManager.getLanguage()) }
    var currentScreen by remember {
        mutableStateOf(if (sessionManager.isLoggedIn()) AppScreen.DASHBOARD else AppScreen.LOGIN)
    }
    var selectedTrip by remember { mutableStateOf<TripDetail?>(null) }

    val appStrings = remember(currentLanguage) { stringsFor(currentLanguage) }

    val showBottomBar = currentScreen in setOf(
        AppScreen.DASHBOARD,
        AppScreen.SCHEDULE,
        AppScreen.ATTENDANCE_SALARY,
        AppScreen.PROFILE
    )

    val bottomTabs = remember(appStrings) {
        listOf(
            BottomTab(AppScreen.DASHBOARD, Icons.Default.Home, appStrings.navHome),
            BottomTab(AppScreen.SCHEDULE, Icons.Default.CalendarMonth, appStrings.navSchedule),
            BottomTab(AppScreen.ATTENDANCE_SALARY, Icons.Default.AccountBalanceWallet, appStrings.navEarnings),
            BottomTab(AppScreen.PROFILE, Icons.Default.Person, appStrings.navProfile)
        )
    }

    CompositionLocalProvider(LocalAppStrings provides appStrings) {
        if (currentScreen == AppScreen.LOGIN) {
            LoginScreen(
                currentLanguage = currentLanguage,
                onLanguageChange = { newLang ->
                    currentLanguage = newLang
                    sessionManager.setLanguage(newLang)
                },
                onLoginSuccess = {
                    currentScreen = AppScreen.DASHBOARD
                }
            )
        } else {
            Scaffold(
                containerColor = CargoNavy,
                bottomBar = {
                    if (showBottomBar) {
                        NavigationBar(
                            containerColor = CargoSurface,
                            tonalElevation = 0.dp
                        ) {
                            bottomTabs.forEach { tab ->
                                val selected = currentScreen == tab.screen
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { currentScreen = tab.screen },
                                    icon = {
                                        Icon(
                                            imageVector = tab.icon,
                                            contentDescription = tab.label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = tab.label,
                                            fontSize = 11.sp,
                                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                            maxLines = 1
                                        )
                                    },
                                    colors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = CargoPrimaryLight,
                                        selectedTextColor = CargoPrimaryLight,
                                        unselectedIconColor = CargoTextMuted,
                                        unselectedTextColor = CargoTextMuted,
                                        indicatorColor = CargoPrimary.copy(alpha = 0.18f)
                                    )
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(bottom = innerPadding.calculateBottomPadding())
                ) {
                    when (currentScreen) {
                        AppScreen.DASHBOARD -> {
                            DriverHomeScreen(
                                currentLanguage = currentLanguage,
                                onLanguageChange = { newLang ->
                                    currentLanguage = newLang
                                    sessionManager.setLanguage(newLang)
                                },
                                onNavigateToTripDetails = { trip ->
                                    selectedTrip = trip
                                    currentScreen = AppScreen.TRIP_DETAILS
                                },
                                onNavigateToHistory = { currentScreen = AppScreen.TRIP_HISTORY },
                                onNavigateToProfile = { currentScreen = AppScreen.PROFILE },
                                onNavigateToVehicleDetails = { currentScreen = AppScreen.VEHICLE_DETAILS },
                                onNavigateToDriverDocs = { currentScreen = AppScreen.DRIVER_DOCS },
                                onNavigateToAttendance = { currentScreen = AppScreen.ATTENDANCE_SALARY },
                                onNavigateToInspection = { currentScreen = AppScreen.INSPECTION_COMPLAINTS },
                                onNavigateToSchedule = { currentScreen = AppScreen.SCHEDULE },
                                onNavigateToNotifications = { currentScreen = AppScreen.NOTIFICATIONS },
                                onNavigateToFuelLog = { currentScreen = AppScreen.FUEL_LOG },
                                onNavigateToReferrals = { currentScreen = AppScreen.REFERRAL_WALLET },
                                onLogout = { currentScreen = AppScreen.LOGIN }
                            )
                        }
                        AppScreen.TRIP_DETAILS -> {
                            val tripToDisplay = selectedTrip ?: sessionManager.getCachedActiveTrip() ?: TripDetail()
                            TripDetailsScreen(
                                trip = tripToDisplay,
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.TRIP_HISTORY -> {
                            TripHistoryScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.PROFILE -> {
                            DriverProfileScreen(
                                currentLanguage = currentLanguage,
                                onLanguageChange = { newLang ->
                                    currentLanguage = newLang
                                    sessionManager.setLanguage(newLang)
                                },
                                onNavigateToVehicleDetails = { currentScreen = AppScreen.VEHICLE_DETAILS },
                                onNavigateToDriverDocs = { currentScreen = AppScreen.DRIVER_DOCS },
                                onBack = { currentScreen = AppScreen.DASHBOARD },
                                onLogout = { currentScreen = AppScreen.LOGIN }
                            )
                        }
                        AppScreen.VEHICLE_DETAILS -> {
                            VehicleDetailsScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.DRIVER_DOCS -> {
                            DriverDocsScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.ATTENDANCE_SALARY -> {
                            AttendanceSalaryScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.INSPECTION_COMPLAINTS -> {
                            VehicleInspectionScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.SCHEDULE -> {
                            DriverScheduleScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD },
                                onOpenTrip = { trip ->
                                    selectedTrip = trip
                                    currentScreen = AppScreen.TRIP_DETAILS
                                }
                            )
                        }
                        AppScreen.NOTIFICATIONS -> {
                            NotificationCenterScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.FUEL_LOG -> {
                            FuelLogScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.REFERRAL_WALLET -> {
                            ReferralWalletScreen(
                                onBack = { currentScreen = AppScreen.DASHBOARD }
                            )
                        }
                        AppScreen.LOGIN -> Unit
                    }
                }
            }
        }
    }
}
