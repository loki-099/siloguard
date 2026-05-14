#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <WiFiClientSecure.h>

/* =========================
   PIN CONFIGURATION
========================= */

#define DHTPIN 4
#define DHTTYPE DHT11

const int FAN_PIN = 23;
const int BUZZER_PIN = 22;

const int MQ135_PIN = 33;
const int SOIL_PIN = 34;

const int SOIL_CHANGE_THRESHOLD = 3;

const int GAS_SPIKE_THRESHOLD = 3200;

const float MRI_WARNING_THRESHOLD = 0.55;
const float MRI_CRITICAL_THRESHOLD = 0.70;

int previousSoilMoisture = 0;
int previousGasValue = 0;

/* =========================
   WIFI CREDENTIALS
========================= */

const char* ssid = "REGISTRATION WIFI";
const char* password = "12345678";

/* =========================
   SUPABASE CONFIG
========================= */

String SUPABASE_URL =
  "https://ppdbyklvrmmerxgtqwlm.supabase.co";

String SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBwZGJ5a2x2cm1tZXJ4Z3Rxd2xtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NTYyNTcsImV4cCI6MjA5NDMzMjI1N30.rw1d_7EZDutvts-ucF7q9IKNwoAe-W_aDCRjDuMi4-g";

/* =========================
   API ENDPOINTS
========================= */

String CURRENT_SENSOR_ENDPOINT =
  SUPABASE_URL +
  "/rest/v1/current_sensor_data?id=eq.1";

String ACTUATOR_ENDPOINT =
  SUPABASE_URL +
  "/rest/v1/actuator_states?id=eq.1";

String SENSOR_LOGS_ENDPOINT =
  SUPABASE_URL +
  "/rest/v1/sensor_logs";

String ALERTS_ENDPOINT =
  SUPABASE_URL +
  "/rest/v1/alerts";

String MOLD_LOGS_ENDPOINT =
  SUPABASE_URL +
  "/rest/v1/mold_risk_logs";

/* =========================
   SENSOR OBJECTS
========================= */

DHT dht(DHTPIN, DHTTYPE);

/* =========================
   SENSOR VARIABLES
========================= */

float temperature = 0;
float humidity = 0;

int gasValue = 0;
int soilValue = 0;
int grainMoisturePercent = 0;

float moldRiskIndex = 0.0;
String moldRiskLevel = "LOW";

/* =========================
   ACTUATOR STATES
========================= */

bool fanState = false;
bool buzzerState = false;

bool autoMode = true;

/* =========================
   THRESHOLDS
========================= */

const int GAS_THRESHOLD = 2500;

/* =========================
   TIMERS
========================= */

unsigned long sensorTimer = 0;
unsigned long supabaseTimer = 0;
unsigned long actuatorTimer = 0;
unsigned long historyTimer = 0;

const unsigned long SENSOR_INTERVAL = 2000;
const unsigned long SUPABASE_INTERVAL = 2000;
const unsigned long ACTUATOR_INTERVAL = 3000;
const unsigned long HISTORY_INTERVAL = 300000; // 5 mins

/* =========================
   FLAGS
========================= */

bool highRiskAlreadyLogged = false;

/* =========================
   WIFI CONNECTION
========================= */

void connectWiFi() {

  WiFi.begin(ssid, password);

  Serial.print("Connecting to WiFi");

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
}

void checkRiskEvents() {

  bool moistureChanged =
    abs(grainMoisturePercent - previousSoilMoisture)
    >= SOIL_CHANGE_THRESHOLD;

  bool gasSpike =
    gasValue >= GAS_SPIKE_THRESHOLD;

  bool warningMRI =
    moldRiskIndex >= MRI_WARNING_THRESHOLD;

  bool criticalMRI =
    moldRiskIndex >= MRI_CRITICAL_THRESHOLD;

  if (moistureChanged) {

    insertMoldRiskLog();

    insertAlert(
      "Moisture Change Detected",
      "Rice grain moisture increased unexpectedly.",
      "WARNING"
    );

    Serial.println("Moisture Event Logged!");
  }

  if (gasSpike) {

    insertMoldRiskLog();

    insertAlert(
      "Gas Spike Detected",
      "MQ135 detected abnormal gas concentration.",
      "WARNING"
    );

    Serial.println("Gas Spike Logged!");
  }

  if (warningMRI) {

    insertMoldRiskLog();

    insertAlert(
      "MRI Warning Level",
      "Mold Risk Index exceeded 0.55.",
      "WARNING"
    );

    Serial.println("MRI Warning Logged!");
  }

  if (criticalMRI) {

    insertMoldRiskLog();

    insertAlert(
      "Critical Mold Risk",
      "Mold Risk Index exceeded 0.70.",
      "HIGH"
    );

    Serial.println("Critical MRI Logged!");
  }

  previousSoilMoisture = grainMoisturePercent;
}

/* =========================
   READ SENSORS
========================= */

void readSensors() {

  float t = dht.readTemperature();
  float h = dht.readHumidity();

  if (!isnan(t)) {
    temperature = t;
  }

  if (!isnan(h)) {
    humidity = h;
  }

  gasValue = analogRead(MQ135_PIN);

  soilValue = analogRead(SOIL_PIN);

  // Convert to percentage
  grainMoisturePercent =
    map(soilValue, 4095, 3000, 0, 100);

  // Clamp values
  if (grainMoisturePercent < 0)
    grainMoisturePercent = 0;

  if (grainMoisturePercent > 100)
    grainMoisturePercent = 100;

  Serial.println("===== SENSOR DATA =====");

  Serial.print("Temperature: ");
  Serial.println(temperature);

  Serial.print("Humidity: ");
  Serial.println(humidity);

  Serial.print("MQ135: ");
  Serial.println(gasValue);

  Serial.print("Grain Moisture: ");
  Serial.print(grainMoisturePercent);
  Serial.println("%");
}

/* =========================
   COMPUTE MRI
========================= */

void computeMRI() {

  float Tnorm = temperature / 40.0;
  float RHnorm = humidity / 90.0;

  float MCnorm =
    (4095.0 - soilValue) /
    (4095.0 - 3000.0);

  if (MCnorm < 0) MCnorm = 0;
  if (MCnorm > 1) MCnorm = 1;

  moldRiskIndex =
    (0.2 * Tnorm) +
    (0.3 * RHnorm) +
    (0.5 * MCnorm);

  if (moldRiskIndex < 0.4) {
    moldRiskLevel = "LOW";
  }
  else if (moldRiskIndex < 0.7) {
    moldRiskLevel = "MODERATE";
  }
  else {
    moldRiskLevel = "CRITICAL";
  }

  Serial.print("MRI: ");
  Serial.println(moldRiskIndex);

  Serial.print("Risk Level: ");
  Serial.println(moldRiskLevel);
}

/* =========================
   AUTOMATIC CONTROL
========================= */

void automaticControl() {

  if (autoMode) {

    // FAN LOGIC
    if (
      moldRiskLevel == "MODERATE" ||
      moldRiskLevel == "CRITICAL" ||
      gasValue > GAS_THRESHOLD
    ) {
      fanState = true;
    }
    else {
      fanState = false;
    }

    // BUZZER LOGIC
    if (moldRiskLevel == "CRITICAL") {
      buzzerState = true;
    }
    else {
      buzzerState = false;
    }
  }

  digitalWrite(FAN_PIN, fanState ? HIGH : LOW);

  digitalWrite(BUZZER_PIN, buzzerState ? HIGH : LOW);
}

/* =========================
   UPDATE SUPABASE
========================= */

void updateRealtimeData() {

  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;

  http.begin(client, CURRENT_SENSOR_ENDPOINT);

  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", "Bearer " + SUPABASE_KEY);

  StaticJsonDocument<512> doc;

  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["gas_value"] = gasValue;
  doc["soil_moisture"] = grainMoisturePercent;

  doc["mold_risk_level"] = moldRiskLevel;
  doc["mold_risk_index"] = moldRiskIndex;

  doc["fan_status"] = fanState;
  doc["buzzer_status"] = buzzerState;

  String jsonData;
  serializeJson(doc, jsonData);

  int responseCode = http.PATCH(jsonData);

  Serial.print("Realtime Update Response: ");
  Serial.println(responseCode);

  http.end();
}

/* =========================
   GET ACTUATOR STATES
========================= */

void fetchActuatorStates() {

  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;

  http.begin(client, ACTUATOR_ENDPOINT);

  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", "Bearer " + SUPABASE_KEY);

  int responseCode = http.GET();

  if (responseCode > 0) {

    String payload = http.getString();

    StaticJsonDocument<512> doc;

    deserializeJson(doc, payload);

    JsonObject obj = doc[0];

    autoMode = obj["auto_mode"];

    if (!autoMode) {

      fanState = obj["fan"];
      buzzerState = obj["buzzer"];
    }
  }

  http.end();
}

/* =========================
   INSERT SENSOR LOGS
========================= */

void insertSensorLog() {

  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;

  http.begin(client, SENSOR_LOGS_ENDPOINT);

  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", "Bearer " + SUPABASE_KEY);

  StaticJsonDocument<512> doc;

  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["gas_value"] = gasValue;
  doc["soil_moisture"] = grainMoisturePercent;

  doc["mold_risk_level"] = moldRiskLevel;
  doc["mold_risk_index"] = moldRiskIndex;

  String jsonData;
  serializeJson(doc, jsonData);

  int responseCode = http.POST(jsonData);

  Serial.print("History Log Response: ");
  Serial.print("HTTP Error: ");
  Serial.println(http.errorToString(responseCode));

  http.end();
}

/* =========================
   INSERT ALERT
========================= */

void insertAlert(String title, String message, String severity) {

  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;

  http.begin(client, ALERTS_ENDPOINT);

  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", "Bearer " + SUPABASE_KEY);

  StaticJsonDocument<256> doc;

  doc["title"] = title;
  doc["message"] = message;
  doc["severity"] = severity;

  String jsonData;
  serializeJson(doc, jsonData);

  int responseCode = http.POST(jsonData);

  Serial.print("Alert Response: ");
  Serial.println(responseCode);

  http.end();
}

/* =========================
   INSERT MOLD RISK LOG
========================= */

void insertMoldRiskLog() {

  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;

  http.begin(client, MOLD_LOGS_ENDPOINT);

  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_KEY);
  http.addHeader("Authorization", "Bearer " + SUPABASE_KEY);

  StaticJsonDocument<512> doc;

  doc["mold_risk_level"] = moldRiskLevel;
  doc["mold_risk_index"] = moldRiskIndex;

  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["gas_value"] = gasValue;
  doc["soil_moisture"] = grainMoisturePercent;

  String jsonData;
  serializeJson(doc, jsonData);

  int responseCode = http.POST(jsonData);

  Serial.print("Mold Risk Log Response: ");
  Serial.println(responseCode);

  http.end();
}

/* =========================
   HIGH RISK EVENT HANDLER
========================= */

void handleCriticalRisk() {

  if (moldRiskLevel == "CRITICAL") {

    if (!highRiskAlreadyLogged) {

      insertAlert("Critical Mold Risk",
      "Mold Risk Index exceeded 0.70.",
      "HIGH");

      insertMoldRiskLog();

      highRiskAlreadyLogged = true;
    }
  }
  else {
    highRiskAlreadyLogged = false;
  }
}

/* =========================
   SETUP
========================= */

void setup() {

  Serial.begin(115200);

  pinMode(FAN_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  dht.begin();

  digitalWrite(FAN_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  connectWiFi();
}

/* =========================
   MAIN LOOP
========================= */

void loop() {

  unsigned long currentMillis = millis();

  // SENSOR TASK
  if (currentMillis - sensorTimer >= SENSOR_INTERVAL) {

    sensorTimer = currentMillis;

    readSensors();

    computeMRI();

    automaticControl();

    handleCriticalRisk();

    checkRiskEvents();
  }

  // REALTIME UPDATE TASK
  if (currentMillis - supabaseTimer >= SUPABASE_INTERVAL) {

    supabaseTimer = currentMillis;

    updateRealtimeData();
  }

  // ACTUATOR FETCH TASK
  if (currentMillis - actuatorTimer >= ACTUATOR_INTERVAL) {

    actuatorTimer = currentMillis;

    fetchActuatorStates();
  }

  // HISTORY LOG TASK
  if (currentMillis - historyTimer >= HISTORY_INTERVAL) {

    historyTimer = currentMillis;

    insertSensorLog();
  }

  // WIFI RECONNECT
  if (WiFi.status() != WL_CONNECTED) {

    Serial.println("WiFi Disconnected. Reconnecting...");

    WiFi.reconnect();
  }
}