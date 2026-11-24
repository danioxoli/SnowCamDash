import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('policies', Path(__file__).resolve().parents[1] / 'scripts/audit_policies.py')
policies = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policies)


class PolicyTests(unittest.TestCase):
    def test_evidence_preserves_restrictions_and_discovers_local_terms(self):
        text, evidence, links = policies.extract('''<script>Embedding allowed</script>
        <p>Embedding is not allowed for commercial use without permission.</p>
        <a href="/terms#reuse">Terms</a><a href="https://other.example/legal">Legal</a>''', 'https://provider.example/')
        self.assertNotIn('Embedding allowed', text)
        self.assertIn('not allowed', evidence[0]['excerpt'])
        self.assertIn('commercial-use', evidence[0]['topics'])
        self.assertEqual(links, ['https://provider.example/terms'])

    def test_missing_text_is_not_a_permission(self):
        self.assertEqual(policies.extract('<p>Mountain panorama</p>', 'https://example.com')[1], [])

    def test_multilingual_and_size(self):
        for phrase in ['Riproduzione vietata', 'Kommerzielle Nutzung verboten', 'Tous droits réservés']:
            self.assertTrue(policies.extract('<p>'+phrase+'</p>', 'https://example.com')[1])
        evidence = policies.extract('<p>Copyright ' + 'word '*100 + '</p>', 'https://example.com')[1]
        self.assertTrue(evidence[0]['truncated'])
        self.assertEqual(len(evidence[0]['excerpt'].split()), 60)

    def test_unsafe_links(self):
        for url in ['javascript:alert(1)', 'http://example.com', 'https://user:pass@example.com', 'https://example.com:bad']:
            self.assertFalse(policies.safe_url(url))


if __name__ == '__main__':
    unittest.main()
