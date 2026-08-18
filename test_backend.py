#!/usr/bin/env python
"""Test ChipPilot backend API endpoints."""

import requests
import json
from pathlib import Path

BASE_URL = "http://localhost:8000"

def test_health():
    """Test /health endpoint."""
    print("\n=== Testing /health ===")
    try:
        r = requests.get(f"{BASE_URL}/health", timeout=5)
        print(f"Status: {r.status_code}")
        print(f"Response: {r.json()}")
        return r.status_code == 200
    except Exception as e:
        print(f"ERROR: {e}")
        return False

def test_system_status():
    """Test /system/status endpoint."""
    print("\n=== Testing /system/status ===")
    try:
        r = requests.get(f"{BASE_URL}/system/status", timeout=5)
        print(f"Status: {r.status_code}")
        print(json.dumps(r.json(), indent=2))
        return r.status_code == 200
    except Exception as e:
        print(f"ERROR: {e}")
        return False

def test_root():
    """Test / endpoint."""
    print("\n=== Testing / (root) ===")
    try:
        r = requests.get(f"{BASE_URL}/", timeout=5)
        print(f"Status: {r.status_code}")
        print(json.dumps(r.json(), indent=2))
        return r.status_code == 200
    except Exception as e:
        print(f"ERROR: {e}")
        return False

def test_upload():
    """Test /upload endpoint."""
    print("\n=== Testing /upload ===")
    try:
        # Create a simple Verilog file
        rtl_content = b"module test(); endmodule"
        files = {"file": ("test.v", rtl_content)}
        r = requests.post(f"{BASE_URL}/api/upload", files=files, timeout=10)
        print(f"Status: {r.status_code}")
        result = r.json()
        print(json.dumps(result, indent=2))
        if r.status_code == 201:
            return result.get("job_id")
        return None
    except Exception as e:
        print(f"ERROR: {e}")
        return None

def test_optimize(job_id):
    """Test /optimize endpoint."""
    print(f"\n=== Testing /optimize with job_id={job_id} ===")
    try:
        data = {
            "job_id": job_id,
            "top_module": "test",
            "max_candidates": 5
        }
        r = requests.post(f"{BASE_URL}/api/optimize", json=data, timeout=10)
        print(f"Status: {r.status_code}")
        print(json.dumps(r.json(), indent=2))
        return r.status_code == 200
    except Exception as e:
        print(f"ERROR: {e}")
        return False

def test_job_status(job_id):
    """Test /job/{job_id}/status endpoint."""
    print(f"\n=== Testing /job/{job_id}/status ===")
    try:
        r = requests.get(f"{BASE_URL}/api/job/{job_id}/status", timeout=5)
        print(f"Status: {r.status_code}")
        print(json.dumps(r.json(), indent=2))
        return r.status_code == 200
    except Exception as e:
        print(f"ERROR: {e}")
        return False

if __name__ == "__main__":
    print("ChipPilot Backend API Test Suite")
    print("=" * 50)
    
    # Test basic endpoints
    health_ok = test_health()
    system_ok = test_system_status()
    root_ok = test_root()
    
    print("\n" + "=" * 50)
    print(f"Basic tests: Health={health_ok}, System={system_ok}, Root={root_ok}")
    
    if health_ok:
        # Test upload and optimization flow
        job_id = test_upload()
        if job_id:
            print(f"\n✓ Upload successful. Job ID: {job_id}")
            test_job_status(job_id)
            opt_ok = test_optimize(job_id)
            if opt_ok:
                print(f"\n✓ Optimization started. Job ID: {job_id}")
                # Poll status
                import time
                for i in range(3):
                    time.sleep(2)
                    test_job_status(job_id)
        else:
            print("\n✗ Upload failed")
    else:
        print("\n✗ Backend health check failed")
