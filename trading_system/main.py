import subprocess
import time
import logging
import sys

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SystemMain")

def start_system():
    logger.info("Starting Multi-Tier AI Trading System...")
    
    processes = []
    
    try:
        # Start Tier 01
        p1 = subprocess.Popen([sys.executable, "tier01_data_engine.py"])
        processes.append(p1)
        time.sleep(1)
        
        # Start Tier 02
        p2 = subprocess.Popen([sys.executable, "tier02_prediction_engine.py"])
        processes.append(p2)
        time.sleep(1)
        
        # Start Tier 03
        p3 = subprocess.Popen([sys.executable, "tier03_trade_planner.py"])
        processes.append(p3)
        time.sleep(1)
        
        # Tier 04 is MT5 EA, needs to be run in MetaTrader 5
        logger.info("Tier 04 (MT5 EA) must be started manually in MetaTrader 5.")
        
        # Start Tier 05
        p5 = subprocess.Popen([sys.executable, "tier05_ratchet_exit_manager.py"])
        processes.append(p5)
        
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        logger.info("Shutting down system...")
        for p in processes:
            p.terminate()

if __name__ == "__main__":
    start_system()
