import sys
import os
import traceback

scripts_dir = os.path.join(os.path.dirname(__file__), 'scripts')
if scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)

def application(environ, start_response):
    path = environ.get('PATH_INFO', '') or environ.get('REQUEST_URI', '')

    # debug
    try:
        with open('/tmp/wsgi_debug.log', 'a') as f:
            f.write(f"PATH: {path}\n")
    except:
        pass

    if 'sitemap.xml' in path:
        try:
            import sitemap
            return sitemap.handle(environ, start_response)
        except Exception as e:
            traceback.print_exc()
            start_response('500 Internal Server Error', [('Content-Type', 'text/plain')])
            return [f'Error in sitemap: {e}'.encode()]

    elif 'portfolio/test' in path:
        try:
            import test
            return test.handle(environ, start_response)
        except Exception as e:
            traceback.print_exc()
            start_response('500 Internal Server Error', [('Content-Type', 'text/plain')])
            return [f'Error in test: {e}'.encode()]

    else:
        start_response('404 Not Found', [('Content-Type', 'text/plain')])
        return [b'Not found']