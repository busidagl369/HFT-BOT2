import asyncio
import zmq
import zmq.asyncio
import json
import time
import logging
import numpy as np

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(name)s: %(message)s')
logger = logging.getLogger("Tier02_PredictionEngine")

class PredictionEngine:
    def __init__(self, config):
        self.config = config
        self.context = zmq.asyncio.Context()
        
        self.sub_socket = self.context.socket(zmq.SUB)
        self.sub_socket.connect(config.get("data_pub_address", "tcp://127.0.0.1:5551"))
        self.sub_socket.setsockopt_string(zmq.SUBSCRIBE, "DATA")
        
        self.pub_socket = self.context.socket(zmq.PUB)
        self.pub_socket.bind(config.get("pred_pub_address", "tcp://127.0.0.1:5552"))
        
        self.prediction_id = 0

    def predict(self, data):
        # Hybrid Expert Architecture logic here
        self.prediction_id += 1
        direction = np.random.choice(["up", "down", "flat"], p=[0.4, 0.4, 0.2])
        return {
            "prediction_id": f"pred_{self.prediction_id}",
            "timestamp": time.time(),
            "symbol": data.get("symbol"),
            "direction": direction,
            "probability": round(np.random.uniform(0.6, 0.9), 2),
            "confidence": round(np.random.uniform(0.5, 0.95), 2),
            "expected_move": 0.0020,
            "regime": np.random.choice(["trending", "pullback", "breakout", "mean-reverting"]),
            "action_bias": "trend" if direction != "flat" else "neutral"
        }

    async def run(self):
        logger.info("Starting Prediction Engine loop")
        while True:
            try:
                msg = await self.sub_socket.recv_string()
                topic, payload = msg.split(" ", 1)
                data = json.loads(payload)
                
                prediction = self.predict(data)
                await self.pub_socket.send_string(f"PRED {json.dumps(prediction)}")
                logger.info(f"Emitted prediction: {prediction['prediction_id']}")
            except Exception as e:
                logger.error(f"Error in Prediction Engine: {e}")

if __name__ == "__main__":
    config = {
        "data_pub_address": "tcp://127.0.0.1:5551",
        "pred_pub_address": "tcp://127.0.0.1:5552"
    }
    engine = PredictionEngine(config)
    asyncio.run(engine.run())
