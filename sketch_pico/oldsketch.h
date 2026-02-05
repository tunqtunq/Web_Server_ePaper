#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

#include <GxEPD2_BW.h> 
#include <Fonts/FreeMonoBold12pt7b.h>
#include <Fonts/FreeMonoBold18pt7b.h>
#include "layout.h"
#include "GxEPD2_display.h"

const char* WIFI_SSID = "Nha Gom T3";
const char* WIFI_PASSWORD = "20092018";
const char* MQTT_BROKER = "broker.hivemq.com";
const int MQTT_PORT = 1883;
const char* MQTT_TOPIC = "esp32/product";

#if defined(ARDUINO_RASPBERRY_PI_PICO) || defined(ARDUINO_RASPBERRY_PI_PICO_W)
// package https://github.com/earlephilhower/arduino-pico
SPIClassRP2040 SPIn(spi1, 12, 13, 10, 11);
#endif

WiFiClient espClient;
PubSubClient mqttClient(espClient);

bool needUpdate = false;
String productName = "";
long productPrice = 0;

// Hàm hỗ trợ in text căn giữa và xuống dòng
// Lưu ý: Trong GxEPD2, hàm này sẽ được gọi nhiều lần trong vòng lặp trang
void printText(String text, int16_t y, int16_t maxWidth, const GFXfont* font) {
  display.setFont(font);
  int16_t x1, y1;
  uint16_t w, h;
  
  display.getTextBounds("A", 0, 0, &x1, &y1, &w, &h);
  int16_t lineHeight = h + 6; 
  int16_t centerX = display.width() / 2;

  String words[50]; 
  int wordCount = 0;
  int start = 0;
  int end = text.indexOf(' ');
  while (end != -1 && wordCount < 50) {
    words[wordCount++] = text.substring(start, end);
    start = end + 1;
    end = text.indexOf(' ', start);
  }
  words[wordCount++] = text.substring(start);

  String currentLine = "";
  int16_t cursorY = y;

  for (int i = 0; i < wordCount; i++) {
    String testLine;
    if (currentLine.length() > 0) {
      testLine = currentLine + " " + words[i];
    } else {
      testLine = words[i];
    }

    display.getTextBounds(testLine, 0, 0, &x1, &y1, &w, &h);

    if (w > maxWidth) {
      display.getTextBounds(currentLine, 0, 0, &x1, &y1, &w, &h);
      display.setCursor(centerX - (w / 2), cursorY);
      display.print(currentLine);
      cursorY += lineHeight;
      currentLine = words[i]; 
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine.length() > 0) {
    display.getTextBounds(currentLine, 0, 0, &x1, &y1, &w, &h);
    display.setCursor(centerX - (w / 2), cursorY);
    display.print(currentLine);
  }
}

// --- HÀM VẼ GIAO DIỆN (CHUYỂN ĐỔI SANG GxEPD2) ---
void drawProduct(const String& name, long price) {
  // Báo hiệu cập nhật toàn màn hình
  display.setFullWindow();
  display.firstPage();
  do {
    display.setRotation(0); 
    display.fillScreen(GxEPD_WHITE);
    display.drawBitmap(0, 0, layout_bits, 128, 296, GxEPD_BLACK);

    display.setRotation(1); 

    int16_t box_X = 160; 
    int16_t box_Y = 0;
    int16_t box_W = 120; 
    int16_t box_H = 50;  

    display.setFont(&FreeMonoBold18pt7b);
    display.setTextColor(GxEPD_WHITE); // Chữ trắng trên nền đen (nếu layout chỗ này màu đen)
    // Nếu layout chỗ giá tiền là nền trắng, hãy đổi thành GxEPD_BLACK

    String priceStr = String(price); 
    int16_t x1, y1;
    uint16_t w, h;
    display.getTextBounds(priceStr, 0, 0, &x1, &y1, &w, &h);
    
    // Căn giữa giá tiền trong box
    display.setCursor(box_X + (box_W - w) / 2, box_Y + (box_H / 2) + (h / 2)); 
    display.print(priceStr);

    display.setTextColor(GxEPD_BLACK);
    // Gọi hàm in tên sản phẩm
    printText(name, 100, 288, &FreeMonoBold12pt7b);

  } while (display.nextPage()); // Tiếp tục cho đến khi vẽ hết các phần
}

// Màn hình chờ tín hiệu
void showWaitingScreen() {
  display.setFullWindow();
  display.firstPage();
  do {
    display.setRotation(1);
    display.fillScreen(GxEPD_WHITE);
    display.setTextColor(GxEPD_BLACK);
    display.setFont(&FreeMonoBold12pt7b);

    int16_t x1, y1;
    uint16_t w, h;

    String title = "E-Ink Display";
    display.getTextBounds(title, 0, 0, &x1, &y1, &w, &h);
    display.setCursor((display.width() - w) / 2, 50);
    display.print(title);

    String status = "Cho tin hieu...";
    display.getTextBounds(status, 0, 0, &x1, &y1, &w, &h);
    display.setCursor((display.width() - w) / 2, 90);
    display.print(status);
  } while (display.nextPage());
}

// CALLBACK MQTT (Giữ nguyên logic)
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message;
  message.reserve(length);
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }

  Serial.println("\n📥 [" + String(topic) + "] " + message);

  JsonDocument doc;
  if (deserializeJson(doc, message)) {
    Serial.println("❌ Lỗi parse JSON");
    return;
  }

  productName = doc["name"].as<String>();
  productPrice = doc["price"] | 0;
  needUpdate = true;

  mqttClient.publish("esp32/ack", "{\"status\":\"received\"}");
  Serial.println("✅ Nhận: " + productName + " - " + String(productPrice) + " VND");
}

// Kết nối MQTT (Giữ nguyên logic)
void connectMQTT() {
  int retryCount = 0;
  while (!mqttClient.connected() && retryCount < 5) {
    Serial.print("🔄 Kết nối MQTT (lần " + String(retryCount + 1) + ")...");
    String clientId = "ESP32-" + String(random(0xffff), HEX);

    if (mqttClient.connect(clientId.c_str())) {
      Serial.println(" ✅");
      mqttClient.subscribe(MQTT_TOPIC);
      mqttClient.publish("esp32/status", "Active");
      break;
    } else {
      Serial.print(" ❌ (rc=");
      Serial.print(mqttClient.state());
      Serial.println(")");
      delay(5000);
      retryCount++;
    }
  }
}

void connectWiFi() {
  Serial.print("🔌 Kết nối WiFi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts++ < 30) {
    delay(500);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi: " + WiFi.localIP().toString());
  } else {
    Serial.println("\n❌ WiFi thất bại!");
  }
}

void setup() {
  Serial.begin(115200);
  Serial.println();
  Serial.println("setup");
  delay(100); 
#if defined(ARDUINO_RASPBERRY_PI_PICO) || defined(ARDUINO_RASPBERRY_PI_PICO_W)
  display.epd2.selectSPI(SPIn, SPISettings(4000000, MSBFIRST, SPI_MODE0));
  pinMode(15, INPUT_PULLUP); // safety pin
  while (!digitalRead(15)) delay(100);
  // recovery can be done also by holding BOOTSEL during power-up.
  pinMode(16, OUTPUT); digitalWrite(16, HIGH);
#endif

  display.init(115200, true, 2, false);
  
  connectWiFi();
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
  mqttClient.setKeepAlive(60);

  showWaitingScreen();
  Serial.println("\n⏳ Sẵn sàng...\n");
}

void loop() {
  if (!mqttClient.connected()) {
    connectMQTT();
  }
  mqttClient.loop();

  if (needUpdate) {
    drawProduct(productName, productPrice);
    needUpdate = false;
  }
  delay(100);
}
