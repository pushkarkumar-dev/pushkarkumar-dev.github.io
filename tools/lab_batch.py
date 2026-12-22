"""Write home/media/lab/batch.json, the record the gateway demo replays.
Times are seconds after the first of the four jobs was queued, copied from the gateway's
run history. The reasons are its queue answers in plain words, without server names."""
import json, pathlib, sys
peaks = json.loads(pathlib.Path(sys.argv[1]).read_text())
M = 'home/media/lab/'
batch = {
    'date': 'December 21, 2026',
    'gpus': [['RTX 5090', 'first desktop'], ['RTX 5090', 'second desktop'], ['RTX 5090', 'laptop']],
    'jobs': [
        {'name': 'Video', 'ask': 'Make the robot wave', 'gpu': 0, 'start': 9.2, 'end': 95.3, 'type': 'video',
         'src': M + 'video.mp4', 'poster': M + 'image.webp', 'model': 'Pika H3, from one still.',
         'alt': 'A small black desk robot with a yellow visor tilts its head and waves.',
         'why': 'The queue sent this to the first desktop card and cleared its memory before loading the video model, about 21 extra seconds.'},
        {'name': '3D model', 'ask': 'Turn the photo into a mesh', 'gpu': 1, 'start': 2.8, 'end': 245.7, 'type': 'video',
         'src': M + 'turn.mp4', 'poster': M + 'turn.webp', 'model': 'TRELLIS.2 made the mesh; the turntable is rendered in Blender.',
         'alt': 'The same robot as a 3D model, turning all the way round.',
         'why': 'The queue held this for the second desktop card instead of starting on the first. It expected to finish about 32 seconds sooner that way.'},
        {'name': 'Voice', 'ask': 'Say hello', 'gpu': 2, 'start': 18.1, 'end': 48.4, 'type': 'audio',
         'src': M + 'voice.m4a', 'peaks': peaks, 'model': 'Higgs Audio.',
         'text': 'Hi. You just sent a job through the gateway. It picked a graphics card, loaded a voice model, and this is what came back. No cloud was involved.',
         'why': 'Both desktop cards were taken, so this went to the laptop card, once its memory was cleared.'},
        {'name': 'Image', 'ask': 'Photograph a desk robot', 'gpu': 2, 'start': 49.2, 'end': 99.4, 'type': 'layers',
         'src': [M + f'layer-{k}.webp' for k in range(5)],          # back to front
         'model': 'Qwen-Image. A later job split the photo into the five layers you see.',
         'alt': 'Studio photo of a small black desk robot with a yellow visor, coming apart into background, treads, body, head and visor.',
         'why': 'This was last in line and first planned for the second desktop card. The laptop card came free earlier, so the queue changed its mind and used that one.'},
    ],
}
pathlib.Path(M + 'batch.json').write_text(json.dumps(batch, indent=1))
