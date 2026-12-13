BOT_NAME = "uf_research"
SPIDER_MODULES = ["uf_research.spiders"]
NEWSPIDER_MODULE = "uf_research.spiders"

# Be a polite, low-volume visitor: obey robots.txt, one request at a time per site.
ROBOTSTXT_OBEY = True
USER_AGENT = "uf-research (personal music research; low volume)"
CONCURRENT_REQUESTS_PER_DOMAIN = 1
DOWNLOAD_DELAY = 3
AUTOTHROTTLE_ENABLED = True
AUTOTHROTTLE_START_DELAY = 3
HTTPCACHE_ENABLED = True
HTTPCACHE_DIR = "httpcache"

FEED_EXPORT_ENCODING = "utf-8"
