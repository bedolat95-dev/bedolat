package com.bedolat.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Green = Color(0xFF16865B)
private val Ink = Color(0xFF17231E)
private val Muted = Color(0xFF68766F)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(primary = Green, background = Color(0xFFF5F7F6))) {
                BedolatApp()
            }
        }
    }
}

data class StockSignal(
    val symbol: String,
    val company: String,
    val inflowBillion: Double,
    val volumeRatio: Double,
    val buyerPower: Double,
    val eps: Double,
    val dps: Double,
    val priceTrendPositive: Boolean,
    val suspectedTransfer: Boolean
)

data class RankedStock(val stock: StockSignal, val score: Int, val reasons: List<String>)

// Demo-only engine. Replace the sample feed with timestamped, verified market data before real use.
object RankingEngine {
    fun rank(s: StockSignal): RankedStock? {
        if (s.eps <= 0 || s.dps <= 0 || s.inflowBillion <= 0 || s.volumeRatio < 3.0) return null
        var score = 0
        val reasons = mutableListOf<String>()
        score += if (s.inflowBillion >= 20) 25 else 15
        reasons += "ورود پول حقیقی مثبت: ${s.inflowBillion} میلیارد تومان"
        if (s.suspectedTransfer) {
            score += 20
            reasons += "الگوی احتمالی انتقال حقوقی به حقیقی؛ نیازمند تأیید ریزمعاملات"
        }
        score += 20
        reasons += "حجم ${s.volumeRatio} برابر میانگین ۳۰روزه"
        if (s.buyerPower >= 1.5) {
            score += 15
            reasons += "قدرت خریدار حقیقی مناسب"
        }
        if (s.priceTrendPositive) {
            score += 10
            reasons += "روند قیمت مثبت"
        }
        score += 10
        reasons += "EPS و DPS مثبت"
        return RankedStock(s, score.coerceAtMost(100), reasons)
    }
}

private val demoStocks = listOf(
    StockSignal("نمونه۱", "نماد آزمایشی یک", 42.5, 4.2, 2.1, 850.0, 320.0, true, true),
    StockSignal("نمونه۲", "نماد آزمایشی دو", 31.0, 3.6, 1.7, 410.0, 180.0, true, false),
    StockSignal("نمونه۳", "نماد آزمایشی سه", 18.0, 3.1, 1.2, 260.0, 90.0, false, true),
    StockSignal("نمونه۴", "نماد آزمایشی چهار", -5.0, 5.0, 2.0, 500.0, 200.0, true, false),
    StockSignal("نمونه۵", "نماد آزمایشی پنج", 27.0, 2.1, 1.8, 600.0, 240.0, true, true)
)

@Composable
fun BedolatApp() {
    var tab by remember { mutableStateOf(0) }
    val ranked = remember { demoStocks.mapNotNull(RankingEngine::rank).sortedByDescending { it.score }.take(10) }

    Scaffold(
        containerColor = Color(0xFFF5F7F6),
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                NavigationBarItem(selected = tab == 0, onClick = { tab = 0 }, icon = { Text("⌂") }, label = { Text("رادار سهم") })
                NavigationBarItem(selected = tab == 1, onClick = { tab = 1 }, icon = { Text("◎") }, label = { Text("رادار سیگنال") })
                NavigationBarItem(selected = tab == 2, onClick = { tab = 2 }, icon = { Text("☰") }, label = { Text("راهنما") })
            }
        }
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Spacer(Modifier.height(12.dp))
                Text("BEDOLAT AI", fontSize = 25.sp, fontWeight = FontWeight.Black, color = Ink)
                Text("دستیار هوشمند پایش بورس ایران", color = Muted, fontSize = 13.sp)
                Spacer(Modifier.height(8.dp))
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF4D8)),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Text("نسخه آزمایشی — داده واقعی متصل نیست", fontWeight = FontWeight.Bold, color = Color(0xFF805400))
                        Text("نمادها و اعداد این صفحه ساختگی‌اند و سیگنال معاملاتی محسوب نمی‌شوند.", color = Color(0xFF805400), fontSize = 12.sp)
                    }
                }
                Spacer(Modifier.height(8.dp))
            }

            if (tab == 0) {
                item { Text("۱۰ نماد برتر مستعد رشد", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = Ink) }
                item { Text("فیلتر: ورود پول حقیقی، حجم حداقل ۳ برابر، EPS مثبت و DPS غیرصفر", color = Muted, fontSize = 12.sp) }
                if (ranked.isEmpty()) item { Text("در داده‌های فعلی نمادی از فیلتر عبور نکرده است.") }
                items(ranked) { item -> StockCard(item) }
            } else if (tab == 1) {
                item { Text("رادار کانال‌ها و سایت‌ها", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = Ink) }
                item { InfoCard("ثبت سیگنال با زمان انتشار", "برای هر منبع، نماد، زمان دقیق انتشار، قیمت لحظه انتشار، حدضرر و هدف ثبت می‌شود.") }
                item { InfoCard("کارنامه بدون حذف بازنده‌ها", "بازده خالص، افت سرمایه، نرخ موفقیت و سیگنال‌های ویرایش یا حذف‌شده ارزیابی می‌شوند.") }
                item { InfoCard("تشخیص تبلیغ هماهنگ", "تکرار ناگهانی نمادها و هم‌زمانی تبلیغ با حجم غیرعادی فقط هشدار ریسک است؛ اثبات رانت یا تخلف نیست.") }
                item { Text("هیچ کانال یا سایت زنده‌ای هنوز متصل نشده است.", color = Muted, fontSize = 12.sp) }
            } else {
                item { Text("قواعد و وضعیت پروژه", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = Ink) }
                item { InfoCard("قواعد سخت‌گیرانه", "EPS باید مثبت و DPS غیرصفر باشد. داده ناقص یا قدیمی نباید سیگنال تولید کند.") }
                item { InfoCard("کدبه‌کد", "آمار روزانه حقیقی/حقوقی به‌تنهایی کدبه‌کد را ثابت نمی‌کند؛ تأیید نیازمند ریزمعاملات و داده زمان‌دار است.") }
                item { InfoCard("قبل از انتشار", "اتصال داده معتبر، بک‌تست با کارمزد و محدودیت دامنه نوسان، سپس اجرای آزمایشی بدون پول واقعی لازم است.") }
            }
            item {
                Spacer(Modifier.height(16.dp))
                Text("نسخه 1.0.0-alpha1 • بدون اتصال معاملاتی", color = Muted, fontSize = 11.sp)
            }
        }
    }
}

@Composable
fun StockCard(item: RankedStock) {
    Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(item.stock.symbol, fontWeight = FontWeight.Bold, fontSize = 18.sp, color = Ink)
                    Text(item.stock.company, color = Muted, fontSize = 11.sp)
                }
                Surface(color = Color(0xFFE5F4EC), shape = RoundedCornerShape(10.dp)) {
                    Text("${item.score}/100", Modifier.padding(horizontal = 12.dp, vertical = 7.dp), color = Green, fontWeight = FontWeight.Bold)
                }
            }
            item.reasons.forEach { Text("• $it", color = Muted, fontSize = 12.sp) }
        }
    }
}

@Composable
fun InfoCard(title: String, body: String) {
    Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(14.dp)) {
        Column(Modifier.padding(14.dp)) {
            Text(title, fontWeight = FontWeight.Bold, color = Ink)
            Spacer(Modifier.height(4.dp))
            Text(body, color = Muted, fontSize = 12.sp)
        }
    }
}
