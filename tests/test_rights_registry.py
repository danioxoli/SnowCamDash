import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('rights', Path(__file__).resolve().parents[1] / 'scripts/rights_registry.py')
rights = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rights)


class RegistryTests(unittest.TestCase):
    def test_sync_preserves_review_and_never_promotes_legacy_green(self):
        old_root, old_registry = rights.ROOT, rights.REGISTRY
        with tempfile.TemporaryDirectory() as directory:
            try:
                rights.ROOT = Path(directory)
                rights.REGISTRY = rights.ROOT / 'internal/authorizations.json'
                (rights.ROOT / 'data').mkdir()
                camera = {'id': 'test', 'name': 'Test', 'location': 'Mountain', 'provider': 'Provider',
                          'sourceUrl': 'https://example.com', 'rights': {'openness': 'green'}, 'credit': 'Owner'}
                (rights.ROOT / 'data/cameras.json').write_text(json.dumps([camera]), encoding='utf-8')
                rights.synchronize()
                data = json.loads(rights.REGISTRY.read_text(encoding='utf-8'))
                self.assertEqual(data['cameras']['test']['commercialUse'], 'unknown')
                data['cameras']['test']['notes'] = 'Manual evidence must survive imports'
                rights.REGISTRY.write_text(json.dumps(data), encoding='utf-8')
                rights.synchronize()
                result = rights.review_report({'test', 'missing'})
                records = {r['cameraId']: r for r in result['records']}
                self.assertEqual(records['test']['notes'], 'Manual evidence must survive imports')
                self.assertFalse(records['test']['commercialPublicationCleared'])
                self.assertEqual(records['missing']['reviewStatus'], 'missing-record')
            finally:
                rights.ROOT, rights.REGISTRY = old_root, old_registry


if __name__ == '__main__':
    unittest.main()
