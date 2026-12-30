package com.example.jaibhavanicargo.data.local

import android.content.Context
import android.content.SharedPreferences
import com.example.jaibhavanicargo.data.api.DriverApiClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * Lightweight, persistent offline-first mutation queue for rural highway dead zones.
 * Ensures driver fuel logs and maintenance defects are never lost when signal drops,
 * and auto-syncs when connectivity returns.
 */
class OfflineSyncQueue(context: Context) {
    private val appContext = context.applicationContext
    private val prefs: SharedPreferences =
        appContext.getSharedPreferences("jb_offline_sync_queue", Context.MODE_PRIVATE)

    companion object {
        private const val KEY_QUEUE = "pending_mutations_json"
        const val TYPE_FUEL_LOG = "FUEL_LOG"
        const val TYPE_DEFECT = "MAINTENANCE_DEFECT"
    }

    fun getPendingCount(): Int = loadArray().length()

    fun enqueueFuelLog(
        kms: Double,
        liters: Double,
        totalCost: Double,
        paymentMethod: String,
        notes: String
    ): String {
        val id = UUID.randomUUID().toString()
        val item = JSONObject().apply {
            put("mutation_id", id)
            put("type", TYPE_FUEL_LOG)
            put("created_at", System.currentTimeMillis())
            put("kms", kms)
            put("liters", liters)
            put("total_cost", totalCost)
            put("payment_method", paymentMethod)
            put("notes", notes)
        }
        appendItem(item)
        return id
    }

    fun enqueueDefect(category: String, description: String, severity: String): String {
        val id = UUID.randomUUID().toString()
        val item = JSONObject().apply {
            put("mutation_id", id)
            put("type", TYPE_DEFECT)
            put("created_at", System.currentTimeMillis())
            put("category", category)
            put("description", description)
            put("severity", severity)
        }
        appendItem(item)
        return id
    }

    /**
     * Attempts to flush all queued mutations to the live website API.
     * Returns pair of (syncedCount, remainingCount).
     */
    suspend fun flush(apiClient: DriverApiClient): Pair<Int, Int> = withContext(Dispatchers.IO) {
        val current = loadArray()
        if (current.length() == 0) return@withContext Pair(0, 0)

        val remaining = JSONArray()
        var synced = 0

        for (i in 0 until current.length()) {
            val item = current.optJSONObject(i) ?: continue
            val type = item.optString("type", "")
            val success = when (type) {
                TYPE_FUEL_LOG -> apiClient.submitFuelLog(
                    kms = item.optDouble("kms", 0.0),
                    liters = item.optDouble("liters", 0.0),
                    totalCost = item.optDouble("total_cost", 0.0),
                    paymentMethod = item.optString("payment_method", "Cash"),
                    notes = item.optString("notes", "")
                ).isSuccess

                TYPE_DEFECT -> apiClient.submitMaintenanceProblem(
                    category = item.optString("category", "Other"),
                    description = item.optString("description", ""),
                    severity = item.optString("severity", "Medium")
                ).isSuccess

                else -> true // Drop unknown malformed entry
            }

            if (success) {
                synced++
            } else {
                remaining.put(item)
            }
        }

        saveArray(remaining)
        Pair(synced, remaining.length())
    }

    private fun appendItem(item: JSONObject) {
        val arr = loadArray()
        arr.put(item)
        saveArray(arr)
    }

    private fun loadArray(): JSONArray {
        val raw = prefs.getString(KEY_QUEUE, "[]") ?: "[]"
        return try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
    }

    private fun saveArray(arr: JSONArray) {
        prefs.edit().putString(KEY_QUEUE, arr.toString()).apply()
    }
}
