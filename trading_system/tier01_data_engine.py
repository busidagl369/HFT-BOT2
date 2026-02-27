import asyncio
import zmq
import zmq.asyncio
import json
import time
import pandas as pd
import numpy as np
import logging

# Note: MetaTrader5 is Windows only. Mocking for cross-platform compatibility in this example.
try:
    import MetaTrader5 as mt5
    MT5_AVAILABLE = True
except ImportError:
    MT5_AVAILABLE = False

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(name)s: %(message)s')
logger = logging.getLogger("Tier01_DataEngine")

class DataEngine:
    def __init__(self, config):
        self.config = config
        self.symbol = config.get("symbol", "EURUSD")
        self.context = zmq.asyncio.Context()
        self.pub_socket = self.context.socket(zmq.PUB)
        self.pub_socket.bind(config.get("data_pub_address", "tcp://127.0.0.1:5551"))
        self.ticks = []
        self.candles = pd.DataFrame()
        
    async def connect_mt5(self):
        if not MT5_AVAILABLE:
            logger.warning("MetaTrader5 package not available. Running in mock mode.")
            return True
            
        if not mt5.initialize():
            logger.error("MT5 initialization failed")
            return False
        if not mt5.symbol_select(self.symbol, True):
            logger.error(f"Failed to select {self.symbol}")
            return False
        logger.info("Connected to MT5")
        return True

    def get_features(self):
        # Compute ATR, momentum, spread, etc.
        return {
            "atr": 0.0015,
            "momentum": 0.0002,
            "spread": 0.0001,
            "bid_ask_imbalance": 0.1
        }

    async def run(self):
        await self.connect_mt5()
        logger.info("Starting Data Engine loop")
        
        mock_bid = 1.1000
        while True:
            try:
                if MT5_AVAILABLE:
                    tick = mt5.symbol_info_tick(self.symbol)
                    if tick is None:
                        await asyncio.sleep(0.1)
                        continue
                    bid, ask, last = tick.bid, tick.ask, tick.last
                else:
                    # Mock data generation
                    mock_bid += np.random.normal(0, 0.0001)
                    bid, ask, last = mock_bid, mock_bid + 0.0001, mock_bid
                
                features = self.get_features()
                
                packet = {
                    "timestamp": time.time(),
                    "symbol": self.symbol,
                    "tick": {
                        "bid": bid,
                        "ask": ask,
                        "last": last
                    },
                    "features": features,
                    "microstructure": [], # Tensors
                    "relational": {},
                    "event_flags": {}
                }
                
                await self.pub_socket.send_string(f"DATA {json.dumps(packet)}")
                await asyncio.sleep(1.0) # 1 second update cycle
            except Exception as e:
                logger.error(f"Error in Data Engine: {e}")
                await asyncio.sleep(1)

if __name__ == "__main__":
    config = {"symbol": "EURUSD", "data_pub_address": "tcp://127.0.0.1:5551"}
    engine = DataEngine(config)
    asyncio.run(engine.run())
