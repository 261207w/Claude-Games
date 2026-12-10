import subprocess,re,json,sys
games=["exo-core","red-button","prism-lab","echo","glimmerkin"]
out={}
for g in games:
    log=subprocess.run(["git","log","--format=%H|%cI|%s","origin/main","--","public/games/%s/index.html"%g],capture_output=True,text=True).stdout.strip().splitlines()
    seen={}
    for line in log:  # newest first
        h,t,sub=line.split("|",2)
        m=re.search(r"v?(\d+\.\d+(?:\.\d+)?)",sub)
        if not m: continue
        v=m.group(1)
        if v not in seen: seen[v]=(h,t,sub)
    out[g]=seen
json.dump({g:{v:list(x) for v,x in s.items()} for g,s in out.items()},open("/tmp/versions.json","w"),indent=1)
for g,s in out.items(): print(g,list(s.keys()))
