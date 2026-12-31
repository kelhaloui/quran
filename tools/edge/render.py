"""Build the Star Journey Arabic prompts. Only public learning prompts are submitted."""
import asyncio, edge_tts, json, io, subprocess, hashlib, random
import imageio_ffmpeg
from mutagen.mp3 import MP3
from pathlib import Path
from array import array

work=Path('tools/edge-output/edge')
work.mkdir(exist_ok=True,parents=True)
src=json.loads(Path('tools/edge/text.json').read_text())
voice='ar-SA-HamedNeural'
ff=imageio_ffmpeg.get_ffmpeg_exe()
def inspect(raw):
    # Edge produces mono 24 kHz MP3. Trim only complete trailing silent frames.
    info=MP3(io.BytesIO(raw)).info
    assert info.channels==1 and info.sample_rate==24000 and info.bitrate==48000
    pcm=subprocess.run([ff,'-hide_banner','-v','error','-f','mp3','-i','pipe:0','-f','s16le','-ac','1','pipe:1'],input=raw,stdout=subprocess.PIPE,check=True).stdout
    samples=array('h',pcm)
    blocks=[max(map(abs,samples[i:i+576])) for i in range(0,len(samples),576)]
    active=[i for i,v in enumerate(blocks) if v>=125]
    if len(active)<5 or max(blocks)<640: raise ValueError('quiet recording')
    if len(raw)%144==0 and len(blocks)*144==len(raw):
        raw=raw[:(active[-1]+7)*144]
    if not 0.18<len(raw)/6000<13.7: raise ValueError('out of range duration '+str(len(raw)/6000))
    return raw


async def speak(key,text):
    for attempt in range(4):
        try:
            media=bytearray()
            stream=edge_tts.Communicate(text,voice,rate='-9%',pitch='+5Hz',connect_timeout=15,receive_timeout=25)
            async for event in stream.stream():
                if event['type']=='audio':media.extend(event['data'])
            return inspect(bytes(media))
        except Exception as e:
            print(key,type(e).__name__)
            if attempt==3:raise RuntimeError('Unable to render '+key) from None
            await asyncio.sleep(2**attempt+random.random())

async def main():
    for key,text in src.items():
        raw=await speak(key,text)
        (work/(key+'.mp3')).write_bytes(raw)
        print(key,len(raw),round(len(raw)/6000,2))
        await asyncio.sleep(.25)
asyncio.run(main())
