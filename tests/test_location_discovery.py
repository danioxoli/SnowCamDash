import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('location_discovery', Path(__file__).resolve().parents[1] / 'scripts/discover-europe-locations.py')
discovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(discovery)


class LocationDiscoveryTests(unittest.TestCase):
    def test_names_come_from_headings_not_image_captions(self):
        parser = discovery.Cards()
        parser.feed('''<a class="group grid" href="/it/colere">
          <img alt="A long descriptive photo caption" src="/photo.webp">
          <div class="font-extrabold leading-tight">Colere</div>
          <img src="/media/flags/it.svg" alt="">
          <p>Unrelated description that should not be imported.</p></a>''')
        self.assertEqual(list(parser.cards.values()), [{'url':'https://skipedia.org/it/colere','name':'Colere','country':'Italy'}])

    def test_missing_heading_is_not_silently_replaced_by_a_caption(self):
        parser = discovery.Cards()
        parser.feed('<a class="group grid" href="/it/test"><img alt="A view" src="/photo.webp"><img src="/media/flags/it.svg"></a>')
        self.assertNotIn('name',next(iter(parser.cards.values())))


if __name__ == '__main__':
    unittest.main()
