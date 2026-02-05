#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <GxEPD2_BW.h> 
#include <Fonts/FreeMonoBold12pt7b.h>
#include <Fonts/FreeMonoBold18pt7b.h>
#include <Fonts/FreeMonoBold24pt7b.h> 
#include "layout.h"
#include "GxEPD2_display.h"

// cấu hình
const char* WIFI_SSID = "Nha Gom T3";
const char* WIFI_PASSWORD = "20092018";
const char* MQTT_BROKER = "broker.hivemq.com";
const int MQTT_PORT = 1883;
const char* MQTT_TOPIC = "eink/2/product";

#if defined(ARDUINO_RASPBERRY_PI_PICO) || defined(ARDUINO_RASPBERRY_PI_PICO_W)
SPIClassRP2040 SPIn(spi1, 12, 13, 10, 11);
#endif

WiFiClient espClient;
PubSubClient mqttClient(espClient);

bool needUpdate = false;
String productName = "";
long productPrice = 0;
long productSalePrice = 0;
bool productOnSale = false;
String productBarcode = "";

// khởi tạo format mã vạch 
const char* UPC_L_CODES[10] = {"0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"};
const char* UPC_R_CODES[10] = {"1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"};

void drawText(const String& text, int16_t x, int16_t y, int16_t maxWidth, int16_t reducedWidth, const GFXfont* font) {
  display.setFont(font);
  int16_t x1, y1; uint16_t w, h;
  display.getTextBounds("A", 0, 0, &x1, &y1, &w, &h);
  int16_t lineHeight = h + 8; // Tăng khoảng cách dòng một chút cho dễ đọc

  String words[50]; int wordCount = 0; int start = 0;
  while (start < text.length() && wordCount < 50) {
    int end = text.indexOf(' ', start);
    if (end == -1) end = text.length();
    words[wordCount++] = text.substring(start, end);
    start = end + 1;
  }

  String currentLine = "";
  int16_t cursorY = y;
  int lineNum = 1; // Biến đếm dòng

  for (int i = 0; i < wordCount; i++) {
    String testLine = currentLine.length() > 0 ? currentLine + " " + words[i] : words[i];
    display.getTextBounds(testLine, 0, 0, &x1, &y1, &w, &h);
    
    // Chọn độ rộng tối đa dựa trên số thứ tự dòng
    int16_t currentMax = (lineNum == 1) ? maxWidth : reducedWidth;

    if (w > currentMax && currentLine.length() > 0) {
      display.setCursor(x, cursorY);
      display.print(currentLine);
      
      cursorY += lineHeight;
      currentLine = words[i];
      lineNum++; // Chuyển sang dòng tiếp theo
    } else {
      currentLine = testLine;
    }
    
    // Bảo vệ: Không vẽ đè xuống quá thấp (sát mép dưới màn hình)
    if (cursorY > 125) return; 
  }
  
  if (currentLine.length() > 0) {
    display.setCursor(x, cursorY);
    display.print(currentLine);
  }
}

// -vẽ BarCode
void drawBarcodeSegment(int16_t& x, int16_t y, int16_t h, int16_t w, const String& barcode, int start, int end, const char* codes[10]) {
  for (int i = start; i < end; i++) {
    if (barcode[i] >= '0' && barcode[i] <= '9') {
      const char* pattern = codes[barcode[i] - '0'];
      for (int j = 0; j < 7; j++) {
        if (pattern[j] == '1') display.fillRect(x, y, w, h, GxEPD_BLACK);
        x += w;
      }
    }
  }
}

// Khung giới hạn (tên sản phẩm dài quá độ dài khung sẽ ko hiển thị đc đầy đủ)
void drawGuard(int16_t& x, int16_t y, int16_t h, int16_t w, bool extended = true) {
  int16_t guardHeight = extended ? h + 5 : h;
  display.fillRect(x, y, w, guardHeight, GxEPD_BLACK);
  x += w * 2;
  display.fillRect(x, y, w, guardHeight, GxEPD_BLACK);
  x += w * 2;
}

void drawUPCABarcode(const String& barcode, int16_t x, int16_t y, int16_t barHeight, int16_t barWidth) {
  if (barcode.length() != 12) return;
  display.setFont();
  display.setTextColor(GxEPD_BLACK);
  int16_t charWidth = 6;
  int16_t textY = y + barHeight + 6;
  int16_t currentX = x;
  display.setCursor(x - charWidth - 2, textY); display.print(barcode[0]);
  drawGuard(currentX, y, barHeight, barWidth, true);
  int16_t leftStart = currentX;
  drawBarcodeSegment(currentX, y, barHeight, barWidth, barcode, 1, 6, UPC_L_CODES);
  int16_t leftEnd = currentX;
  currentX += barWidth;
  drawGuard(currentX, y, barHeight, barWidth, true);
  int16_t rightStart = currentX;
  drawBarcodeSegment(currentX, y, barHeight, barWidth, barcode, 6, 11, UPC_R_CODES);
  int16_t rightEnd = currentX;
  drawGuard(currentX, y, barHeight, barWidth, true);
  display.setCursor(currentX + 2, textY); display.print(barcode[11]);
  auto drawDigits = [&](int16_t start, int16_t end, int startIdx, int endIdx) {
    float spacing = (float)(end - start) / (endIdx - startIdx);
    for (int i = startIdx; i < endIdx; i++) {
      int16_t charX = start + (int16_t)((i - startIdx) * spacing + (spacing - charWidth) / 2);
      display.setCursor(charX, textY); display.print(barcode[i]);
    }
  };
  drawDigits(leftStart, leftEnd, 1, 6);
  drawDigits(rightStart, rightEnd, 6, 11);
}

void drawProduct(const String& name, long price, long sPrice, bool onSale, const String& barcode) {
  display.setFullWindow();
  display.firstPage();
  do {
    display.setRotation(0); 
    display.fillScreen(GxEPD_WHITE);
    display.drawBitmap(0, 0, layout_bits, 128, 296, GxEPD_BLACK);
    display.setRotation(1); 

    // Hiển thị giá
    display.setTextColor(GxEPD_WHITE);

    if (onSale) {
        //Hiển thị Giá Sale
        display.setFont(&FreeMonoBold18pt7b);
        String sPriceStr = String(sPrice);
        int16_t x1, y1; uint16_t w, h;
        display.getTextBounds(sPriceStr, 0, 0, &x1, &y1, &w, &h);
        display.setCursor(220 - w / 2, 28);
        display.print(sPriceStr);

        //Giá gốc
        display.setFont(&FreeMonoBold12pt7b);
        String priceStr = String(price);
        display.getTextBounds(priceStr, 0, 0, &x1, &y1, &w, &h);
        display.setCursor(220 - w / 2, 46);
        display.print(priceStr);

        display.drawFastHLine(220 - w / 2, 46 - (h / 2), w, GxEPD_WHITE);
    } else {
        display.setFont(&FreeMonoBold18pt7b);
        String priceStr = String(price);
        int16_t x1, y1; uint16_t w, h;
        display.getTextBounds(priceStr, 0, 0, &x1, &y1, &w, &h);
        display.setCursor(220 - w / 2, 32); 
        display.print(priceStr);
    }

    // Tên sản phẩm
    display.setTextColor(GxEPD_BLACK);
    drawText(name, 10, 77, 270,180, &FreeMonoBold12pt7b);

    // Mã vạch
    if (barcode.length() == 12) {
      drawUPCABarcode(barcode, display.width() - 103, display.height() - 43, 25, 1);
    }
  } while (display.nextPage());
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, length)) return;

  productName = doc["name"].as<String>();
  productPrice = doc["price"] | 0;
  productSalePrice = doc["salePrice"] | 0;
  productOnSale = doc["onSale"] | false;
  productBarcode = doc["barcode"].as<String>();
  needUpdate = true;

  mqttClient.publish("pico/ack", "{\"status\":\"received\"}");
}

void connectMQTT() {
  while (!mqttClient.connected()) {
    const char* clientID = "PicoW_ePaper_01";
    if (mqttClient.connect(clientID)) {
      mqttClient.subscribe(MQTT_TOPIC);
    } else {
      delay(5000);
    }
  }
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(500); }
}

void showWaitingScreen() {
  display.setFullWindow();
  display.firstPage();
  do {
    display.setRotation(1);
    display.fillScreen(GxEPD_WHITE);
    display.setTextColor(GxEPD_BLACK);

    drawText("E-Ink Display", 0, 50, display.width(), display.width(), &FreeMonoBold12pt7b);
    drawText("Cho tin hieu...", 0, 90, display.width(), display.width(), &FreeMonoBold12pt7b);
  } while (display.nextPage());
}


void setup() {
  Serial.begin(115200);
  
#if defined(ARDUINO_RASPBERRY_PI_PICO) || defined(ARDUINO_RASPBERRY_PI_PICO_W)
  display.epd2.selectSPI(SPIn, SPISettings(4000000, MSBFIRST, SPI_MODE0));
  pinMode(15, INPUT_PULLUP);
  while (!digitalRead(15)) delay(100);
  pinMode(16, OUTPUT);
  digitalWrite(16, HIGH);
#endif

  display.init(115200, true, 2, false);
  connectWiFi();
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);

  // Màn hình chờ
  showWaitingScreen();
  Serial.println("⏳ Sẵn sàng\n");
}

void loop() {
  if (!mqttClient.connected()) connectMQTT();
  mqttClient.loop();

  if (needUpdate) {
    drawProduct(productName, productPrice, productSalePrice, productOnSale, productBarcode);
    needUpdate = false;
  }
  delay(100);
}