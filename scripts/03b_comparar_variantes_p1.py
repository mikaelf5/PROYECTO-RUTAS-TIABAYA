import json,subprocess,math
P={"Plaza":(-16.4510861,-71.592375),"ColPat":(-16.4450495,-71.6016031),"PatBajo":(-16.4452010,-71.6059694),"PatAlto":(-16.4391368,-71.6061816),
"STeresa":(-16.4428922,-71.5989750),"AltoSJ":(-16.4391939,-71.5978298),"PlazaSJ":(-16.4379762,-71.5973951),"SRita":(-16.4396854,-71.5935902)}
def get(u): return json.loads(subprocess.run(['curl','-s','-A','academic-prototype/1.0',u],capture_output=True,text=True).stdout)
def brg(a,b):
    y=math.sin(math.radians(b[0]-a[0]))*math.cos(math.radians(b[1])); x=math.cos(math.radians(a[1]))*math.sin(math.radians(b[1]))-math.sin(math.radians(a[1]))*math.cos(math.radians(b[1]))*math.cos(math.radians(b[0]-a[0]))
    return math.degrees(math.atan2(y,x))
V={
"A":["Plaza","ColPat","PatBajo","STeresa","AltoSJ","PlazaSJ","SRita","Plaza"],
"B":["Plaza","ColPat","PatBajo","STeresa","PlazaSJ","SRita","Plaza"],
"C":["Plaza","SRita","PlazaSJ","AltoSJ","STeresa","PatBajo","ColPat","Plaza"],
"D":["Plaza","ColPat","PatBajo","PatAlto","STeresa","PlazaSJ","SRita","Plaza"],
}
for k,seq in V.items():
    coords=';'.join(f"{P[n][1]},{P[n][0]}" for n in seq)
    r=get(f"https://router.project-osrm.org/route/v1/driving/{coords}?overview=full&geometries=geojson&continue_straight=true")
    rt=r['routes'][0]; g=rt['geometry']['coordinates']
    ut=0
    for i in range(1,len(g)-1):
        b1=brg(g[i-1],g[i]); b2=brg(g[i],g[i+1]); d=abs((b2-b1+180)%360-180)
        if d>165: ut+=1
    print(k,round(rt['distance']),'uturns',ut,[round(l['distance']) for l in rt['legs']])
