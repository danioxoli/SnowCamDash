import importlib.util
import unittest
from email.message import Message
from pathlib import Path

spec = importlib.util.spec_from_file_location('audit', Path(__file__).resolve().parents[1] / 'scripts/audit_headers.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class HeaderTests(unittest.TestCase):
    def verdict(self, pairs, kind='webcam'):
        headers = Message()
        for key, value in pairs:
            headers[key] = value
        return audit.evaluate(headers, 'https://demo.example', 'https://provider.example/embed', kind)[0]

    def test_missing_is_not_permission(self):
        self.assertEqual(self.verdict([]), 'no-block-observed')

    def test_xfo(self):
        for value in ['DENY', 'SAMEORIGIN', 'DENY, SAMEORIGIN']:
            self.assertEqual(self.verdict([('X-Frame-Options', value)]), 'blocked')

    def test_csp_precedence(self):
        self.assertEqual(self.verdict([('X-Frame-Options','DENY'), ('Content-Security-Policy','frame-ancestors https://demo.example')]), 'no-block-observed')

    def test_intersection(self):
        self.assertEqual(self.verdict([('Content-Security-Policy','frame-ancestors *'), ('Content-Security-Policy',"frame-ancestors 'self'")]), 'blocked')

    def test_report_only_is_not_enforced(self):
        self.assertEqual(self.verdict([('Content-Security-Policy-Report-Only',"frame-ancestors 'none'")]), 'no-block-observed')

    def test_wildcard(self):
        self.assertTrue(audit.matches('https://*.example', 'https://demo.example', 'https://provider.example'))
        self.assertFalse(audit.matches('https://*.example', 'https://example', 'https://provider.example'))
        self.assertFalse(audit.matches('https://demo.example:444', 'https://demo.example', 'https://provider.example'))

    def test_unknown_and_image(self):
        self.assertEqual(self.verdict([('Content-Security-Policy','frame-ancestors invalid/path')]), 'review')
        self.assertEqual(self.verdict([('X-Frame-Options','DENY')], 'image'), 'not-applicable')


if __name__ == '__main__':
    unittest.main()
