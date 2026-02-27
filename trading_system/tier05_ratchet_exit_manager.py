import asyncio
import zmq
import zmq.asyncio
import json
import time
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(name)s: %(message)s')
logger = logging.getLogger("Tier05_RatchetExitManager")

class RatchetExitManager:
    def __init__(self, config):
        self.config = config
        self.context = zmq.asyncio.Context()
        
        self.sub_socket = self.context.socket(zmq.SUB)
        self.sub_socket.connect(config.get("exec_pub_address", "tcp://127.0.0.1:5554"))
        self.sub_socket.setsockopt_string(zmq.SUBSCRIBE, "EXEC")
        
        self.pub_socket = self.context.socket(zmq.PUB)
        self.pub_socket.bind(config.get("exit_pub_address", "tcp://127.0.0.1:5555"))
        
        self.positions = {}

    def process_execution_state(self, state):
        prediction_id = state.get("prediction_id")
        pnl = state.get("pnl", 0.0)
        
        if prediction_id not in self.positions:
            self.positions[prediction_id] = {"peak_pnl": pnl, "current_pnl": pnl}
        else:
            self.positions[prediction_id]["current_pnl"] = pnl
            if pnl > self.positions[prediction_id]["peak_pnl"]:
                self.positions[prediction_id]["peak_pnl"] = pnl
                
        peak = self.positions[prediction_id]["peak_pnl"]
        threshold = peak * 0.8 if peak > 0 else -10.0 
        
        exit_triggered = pnl < threshold
        
        return {
            "position_id": prediction_id,
            "prediction_id": prediction_id,
            "peak_profit": peak,
            "current_profit": pnl,
            "threshold": threshold,
            "exit_triggered": exit_triggered
        }

    async def run(self):
        logger.info("Starting Ratchet Exit Manager loop")
        while True:
            try:
                msg = await self.sub_socket.recv_string()
                topic, payload = msg.split(" ", 1)
                state = json.loads(payload)
                
                exit_state = self.process_execution_state(state)
                await self.pub_socket.send_string(f"EXIT {json.dumps(exit_state)}")
                if exit_state["exit_triggered"]:
                    logger.warning(f"Exit triggered for {exit_state['prediction_id']}")
            except Exception as e:
                logger.error(f"Error in Ratchet Exit Manager: {e}")

if __name__ == "__main__":
    config = {
        "exec_pub_address": "tcp://127.0.0.1:5554",
        "exit_pub_address": "tcp://127.0.0.1:5555"
    }
    engine = RatchetExitManager(config)
    asyncio.run(engine.run())
