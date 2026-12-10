import sys
import json
rd=sys.argv[1]; open(rd+"/gyre-changelog.js","w").write("window.GyreChangelog = "+json.dumps(open("docs/CHANGELOG.md").read())+";\n"); src=open('final/gyre-artifact.html').read()
head=src[:src.index("\n/* ---- shared/shell.js ---- */")]
parts=["shared/shell.js","shared/gif.js",rd+"/gyre-core.js",rd+"/gyre-fx.js",rd+"/gyre-themes.js",rd+"/gyre-botlib.js"]+([rd+"/gyre-bots.js"] if __import__("os").path.exists(rd+"/gyre-bots.js") else [])+[rd+"/gyre-changelog.js",rd+"/gyre-view.js"]
open('final/gyre-artifact.html','w').write(head+"".join("\n/* ---- %s ---- */\n%s\n"%(p,open(p).read()) for p in parts)+"\n</script>\n")
