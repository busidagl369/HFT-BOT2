import asyncio
import zmq
import zmq.asyncio
import json
import time
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(name)s: %(message)s')
logger = logging.getLogger("Tier03_TradePlanner")

class TradePlanner:
    def __init__(self, config):
        self.config = config
        self.context = zmq.asyncio.Context()
        
        self.sub_socket = self.context.socket(zmq.SUB)
        self.sub_socket.connect(config.get("pred_pub_address", "tcp://127.0.0.1:5552"))
        self.sub_socket.setsockopt_string(zmq.SUBSCRIBE, "PRED")
        
        self.pub_socket = self.context.socket(zmq.PUB)
        self.pub_socket.bind(config.get("plan_pub_address", "tcp://127.0.0.1:5553"))

    def generate_plan(self, pred):
        if pred["direction"] == "flat" or pred["confidence"] < 0.6:
            return None
            
        base_price = 1.1000 
        spacing = 0.0005
        orders = []
        
        for i in range(3):
            price = base_price - (i * spacing) if pred["direction"] == "up" else base_price + (i * spacing)
            orders.append({
                "price": round(price, 5),
                "volume": round(0.1 * (i + 1), 2),
                "type": "buy_limit" if pred["direction"] == "up" else "sell_limit"
            })
            
        return {
            "prediction_id": pred["prediction_id"],
            "ladder_direction": pred["direction"],
            "ladder_orders": orders,
            "regime": pred["regime"],
            "spacing": spacing,
            "timestamp": time.time()
        }

    async def run(self):
        logger.info("Starting Trade Planner loop")
        while True:
            try:
                msg = await self.sub_socket.recv_string()
                topic, payload = msg.split(" ", 1)
                pred = json.loads(payload)
                
                plan = self.generate_plan(pred)
                if plan:
                    await self.pub_socket.send_string(f"PLAN {json.dumps(plan)}")
                    logger.info(f"Emitted trade plan for {plan['prediction_id']}")
            except Exception as e:
                logger.error(f"Error in Trade Planner: {e}")

if __name__ == "__main__":
    config = {
        "pred_pub_address": "tcp://127.0.0.1:5552",
        "plan_pub_address": "tcp://127.0.0.1:5553"
    }
    engine = TradePlanner(config)
    asyncio.run(engine.run())
