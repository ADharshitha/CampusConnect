"""
Integration Tests for CampusConnect Flask REST API & DSA Workflows
===================================================================
Tests end-to-end functionality:
  1. Login with demo user
  2. Feed retrieval (k-way heap merge)
  3. Search students (Trie prefix matching)
  4. Shortest connection path (BFS)
  5. Recommendations (Jaccard similarity + heap ranking)
  6. Connection request & Undo action (Stack)
"""

import unittest
import json
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import app
import models
from database import init_db
from seed_data import seed_database


class TestCampusConnectAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        seed_database()
        models.reconstruct_dsa_from_db()
        cls.client = app.test_client()

    def test_01_login_success(self):
        resp = self.client.post('/api/auth/login', json={
            "username": "arjun_mehta",
            "password": "password123"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("token", data)
        self.assertEqual(data["user"]["username"], "arjun_mehta")
        self.__class__.token = data["token"]
        self.__class__.arjun_id = data["user"]["id"]

    def test_02_get_home_feed(self):
        resp = self.client.get('/api/posts/feed', headers={
            "Authorization": f"Bearer {self.token}"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("posts", data)
        self.assertGreaterEqual(data["total_posts"], 1)
        self.assertEqual(data["dsa_stats"]["merge_mechanism"], "Max-Heap k-Way Stream Merge")

    def test_03_search_trie(self):
        resp = self.client.get('/api/search?q=rah', headers={
            "Authorization": f"Bearer {self.token}"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertGreaterEqual(data["results_count"], 1)
        names = [u["full_name"] for u in data["results"]]
        self.assertTrue(any("Rahul" in n for n in names))

    def test_04_bfs_connection_path(self):
        # Arjun (1) -> Aditya (7) is connected via a chain of hops
        resp = self.client.get('/api/connections/path?target_id=7', headers={
            "Authorization": f"Bearer {self.token}"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data["connected"])
        self.assertGreater(data["distance"], 1)
        self.assertEqual(data["path"][0], 1)
        self.assertEqual(data["path"][-1], 7)
        self.assertIn("steps_log", data)

    def test_05_recommendations_jaccard(self):
        resp = self.client.get('/api/connections/recommendations', headers={
            "Authorization": f"Bearer {self.token}"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("recommendations", data)
        recs = data["recommendations"]
        self.assertGreater(len(recs), 0)
        # Verify scores are sorted descending by heap
        scores = [r["score"] for r in recs]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_06_dsa_inspect_endpoint(self):
        resp = self.client.get('/api/dsa/inspect')
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("graph", data)
        self.assertIn("hash_table", data)
        self.assertIn("trie", data)
        self.assertIn("heap", data)

    def test_07_gmail_signup_and_login(self):
        # Sign up with new Gmail
        resp = self.client.post('/api/auth/gmail', json={
            "email": "newstudent@gmail.com",
            "mode": "signup",
            "full_name": "New Student",
            "university": "Chanakya University"
        })
        self.assertEqual(resp.status_code, 201)
        data = resp.get_json()
        self.assertIn("token", data)
        self.assertEqual(data["user"]["email"], "newstudent@gmail.com")

        # Login with existing Gmail
        resp2 = self.client.post('/api/auth/gmail', json={
            "email": "newstudent@gmail.com",
            "mode": "login"
        })
        self.assertEqual(resp2.status_code, 200)
        data2 = resp2.get_json()
        self.assertIn("token", data2)
        self.assertEqual(data2["user"]["full_name"], "New Student")

        # Invalid non-gmail address
        resp3 = self.client.post('/api/auth/gmail', json={
            "email": "notgmail@yahoo.com",
            "mode": "login"
        })
        self.assertEqual(resp3.status_code, 400)

    def test_08_image_upload_and_serve(self):
        import io
        # 1x1 transparent PNG bytes
        png_bytes = (
            b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01'
            b'\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00'
            b'\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
        )
        resp = self.client.post(
            '/api/upload',
            data={'file': (io.BytesIO(png_bytes), 'photo.png')},
            content_type='multipart/form-data',
            headers={"Authorization": f"Bearer {self.token}"}
        )
        self.assertEqual(resp.status_code, 201)
        data = resp.get_json()
        self.assertTrue(data["url"].startswith("/uploads/"))

        # Verify uploaded file is served back
        serve_resp = self.client.get(data["url"])
        self.assertEqual(serve_resp.status_code, 200)
        serve_resp.close()

        # Clean up uploaded test file
        uploaded_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../..", data["url"].lstrip("/")))
        if os.path.exists(uploaded_path):
            os.remove(uploaded_path)


if __name__ == '__main__':
    unittest.main()
