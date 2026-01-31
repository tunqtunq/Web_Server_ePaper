import mqtt from "mqtt";

let client = null;
let isConnecting = false;

const ensureConnected = () => {
  if (!client?.connected) {
    console.error("MQTT not connected!");
    return false;
  }
  return true;
};

export const connectMQTT = () => {
  if (client?.connected) {
    console.log("MQTT đã kết nối rồi!");
    return client;
  }

  if (isConnecting) {
    console.log("Đang trong quá trình kết nối MQTT...");
    return;
  }

  isConnecting = true;

  try {
    client = mqtt.connect(
      process.env.MQTT_BROKER_URL || "mqtt://broker.hivemq.com:1883",
      {
        clientId: `backend_${Math.random().toString(16).slice(3)}`,
        clean: true,
        connectTimeout: 4000,
        reconnectPeriod: 1000,
        keepalive: 60,
      }
    );

    client.on("connect", () => {
      isConnecting = false;
      console.log("MQTT connected!");
      
      ["esp32/response", "esp32/status", "eink/+/status"].forEach(topic => {
        client.subscribe(topic, { qos: 1 }, (err) => {
          if (!err) console.log(`Subscribed: ${topic}`);
        });
      });
    });

    client.on("message", (topic, message) => {
      if (topic === "esp32/status") return;
      if (topic === "esp32/response") {
        console.log(`ESP32: ${message.toString()}`);
      }
    });

    client.on("reconnect", () => console.log("MQTT reconnecting..."));
    client.on("error", (err) => {
      isConnecting = false;
      console.error("MQTT Error:", err.message);
    });
    client.on("close", () => {
      isConnecting = false;
      console.log("MQTT connection closed");
    });
    client.on("offline", () => console.log("MQTT offline"));

    return client;

  } catch (err) {
    isConnecting = false;
    console.error("MQTT connect error:", err.message);
  }
};

const publish = (topic, payload, qos = 1, retain = false) => {
  if (!ensureConnected()) return false;

  client.publish(topic, payload, { qos, retain }, (err) => {
    if (err) {
      console.error(`Publish error:`, err.message);
      return false;
    }
    // XUỐNG DÒNG ĐỂ DỄ NHÌN
    console.log(`\nSent to ${topic}:`);
    console.log(payload);
    console.log(''); // Dòng trống
  });

  return true;
};

export const publishProductToEink = (einkId, product) => 
  publish(`eink/${einkId}/product`, JSON.stringify({
    id: product._id,
    name: product.name,
    price: product.price,
    salePrice: product.salePrice || null,
    barcode: product.barcode,
    onSale: !!product.salePrice,
  }));

export const sendCommandToEink = (einkId, command, data = {}) => 
  publish(`eink/${einkId}/command`, JSON.stringify({ command, data }));

export const publishProductToESP32 = (product) => 
  publish("esp32/product", JSON.stringify({
    id: product._id,
    name: product.name,
    price: product.price,
    salePrice: product.salePrice || null,
    barcode: product.barcode,
    onSale: !!product.salePrice,
  }));

export const sendCommandToESP32 = (command, data = {}) => 
  publish("esp32/command", JSON.stringify({ command, data }));

export const publishMessage = (topic, message, options = {}) => 
  publish(topic, message, options.qos || 1, options.retain || false);

export const isConnected = () => client?.connected || false;

export const reconnectMQTT = () => {
  if (client && !client.connected) {
    console.log("Attempting manual reconnect...");
    client.reconnect();
  } else if (!client) {
    connectMQTT();
  }
};

export const disconnectMQTT = () => {
  if (client) {
    client.end(true);
    client = null;
    isConnecting = false;
    console.log("MQTT disconnected");
  }
};

export const getClient = () => client;

export const subscribeToTopic = (topic, qos = 1) => {
  if (!ensureConnected()) return false;
  client.subscribe(topic, { qos }, (err) => {
    if (!err) console.log(`Subscribed: ${topic}`);
  });
  return true;
};

export const unsubscribeFromTopic = (topic) => {
  if (!ensureConnected()) return false;
  client.unsubscribe(topic, (err) => {
    if (!err) console.log(`Unsubscribed: ${topic}`);
  });
  return true;
};