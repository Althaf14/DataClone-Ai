from demo_manager import demo_manager

def test_overrides():
    print("Testing DemoManager Overrides...")
    
    # 1. Test naming convention: REAL_
    real_res = demo_manager.check_for_override("REAL_my_passport.jpg")
    assert real_res is not None
    assert real_res["analysis"]["risk"]["risk_level"] == "low"
    print("PASSED: REAL_ prefix handled correctly.")

    # 2. Test naming convention: FAKE_
    fake_res = demo_manager.check_for_override("FAKE_scanned_id.png")
    assert fake_res is not None
    assert fake_res["analysis"]["risk"]["risk_level"] == "high"
    print("PASSED: FAKE_ prefix handled correctly.")

    # 3. Test exact config override
    override_res = demo_manager.check_for_override("sample_forged_id.jpg")
    assert override_res is not None
    assert override_res["analysis"]["risk"]["risk_level"] == "critical"
    assert "CRITICAL:" in override_res["analysis"]["risk"]["explanations"][0]
    print("PASSED: Config override handled correctly.")

    # 4. Test normal filename
    none_res = demo_manager.check_for_override("normal_document.jpg")
    assert none_res is None
    print("PASSED: Normal filenames pass through correctly.")

    print("\nAll DemoManager tests passed!")

if __name__ == "__main__":
    test_overrides()
