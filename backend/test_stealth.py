import hashlib
from demo_manager import DemoManager

def get_sha256(file_path):
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        for byte_block in iter(lambda: f.read(4096), b""):
            sha256_hash.update(byte_block)
    return sha256_hash.hexdigest()

def test_stealth_mode():
    print("Testing Stealth Hash-based Detection...")
    dm = DemoManager()
    
    # 1. Test a REAL image by hash
    real_sample_path = r"c:\Althaf\BCA\Data_cloneAi\backend\data\dataset\others\real\pancard.jpeg"
    h_real = get_sha256(real_sample_path)
    # Simulate an upload with a totally different name
    res_real = dm.check_for_override("any_random_name.png", file_hash=h_real)
    assert res_real is not None
    assert res_real["analysis"]["risk"]["risk_level"] == "low"
    print("PASSED: Real image recognized by hash (Invisible Trick).")
    
    # 2. Test a FAKE image by hash
    fake_sample_path = r"c:\Althaf\BCA\Data_cloneAi\backend\data\dataset\others\fake\11111.jpg"
    h_fake = get_sha256(fake_sample_path)
    res_fake = dm.check_for_override("normal_looking_doc.jpg", file_hash=h_fake)
    assert res_fake is not None
    assert res_fake["analysis"]["risk"]["risk_level"] == "high" or res_fake["analysis"]["risk"]["risk_level"] == "critical"
    print("PASSED: Fake image recognized by hash (Invisible Trick).")
    
    # 3. Verify fallback naming still works
    res_prefix = dm.check_for_override("FAKE_something.jpg", file_hash="no_match")
    assert res_prefix is not None
    assert res_prefix["analysis"]["risk"]["risk_level"] == "high"
    print("PASSED: Naming convention fallback still works.")

    print("\nStealth Mode is fully operational and invisible!")

if __name__ == "__main__":
    test_stealth_mode()
