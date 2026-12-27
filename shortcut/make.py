"""Writes the unsigned "Gym Log to Health" shortcut. Sign it on a Mac before use:

    python3 make.py
    shortcuts sign --mode anyone --input unsigned.shortcut --output "../public/Gym Log to Health.shortcut"

The app sends {"type", "minutes", "start"} as text (see src/health.ts). There is one step per type,
because the Log Workout action takes a fixed type.
"""
import plistlib, re, uuid

NAME = 'Gym Log to Health'
source = open('../src/health.ts').read()
TYPES = sorted(set(re.findall(r":\s*'([A-Z][A-Za-z ]+)'", source.split('const types')[1].split('\n}')[0])) | {'Traditional Strength Training', 'Other'})
new = lambda key: str(uuid.uuid5(uuid.NAMESPACE_URL, f'gym-log/{key}')).upper()

def output(key, name): return {'OutputUUID': new(key), 'OutputName': name, 'Type': 'ActionOutput'}
def attach(value): return {'Value': value, 'WFSerializationType': 'WFTextTokenAttachment'}
def text(value): return {'Value': {'string': '\ufffc', 'attachmentsByRange': {'{0, 1}': value}}, 'WFSerializationType': 'WFTextTokenString'}
def action(name, **p): return {'WFWorkflowActionIdentifier': f'is.workflow.actions.{name}', 'WFWorkflowActionParameters': p}
def value(key): return action('getvalueforkey', UUID=new(key), WFInput=attach(output('dict', 'Dictionary')), WFGetDictionaryValueType='Value', WFDictionaryKey=key)

actions = [
    action('detect.dictionary', UUID=new('dict'), WFInput=attach({'Type': 'ExtensionInput'})),
    value('type'), value('minutes'), value('start'),
    action('detect.date', UUID=new('date'), WFInput=attach(output('start', 'Dictionary Value'))),
]
for t in TYPES:
    group = new(f'if-{t}')
    actions += [
        action('conditional', GroupingIdentifier=group, WFControlFlowMode=0, WFCondition=4, WFConditionalActionString=t,
               WFInput={'Type': 'Variable', 'Variable': attach(output('type', 'Dictionary Value'))}),
        action('health.workout.log', UUID=new(f'log-{t}'), WFWorkoutReadableActivityType=t, WFWorkoutDate=text(output('date', 'Dates')),
               WFWorkoutDuration={'Value': {'Magnitude': attach(output('minutes', 'Dictionary Value')), 'Unit': 'min'}, 'WFSerializationType': 'WFQuantityFieldValue'}),
        action('conditional', GroupingIdentifier=group, WFControlFlowMode=2, UUID=new(f'end-{t}')),
    ]
actions.append(action('notification', UUID=new('done'), WFNotificationActionTitle='Gym Log', WFNotificationActionBody='Saved to Apple Health'))

with open('unsigned.shortcut', 'wb') as f:
    plistlib.dump({
        'WFWorkflowName': NAME, 'WFWorkflowActions': actions, 'WFWorkflowClientVersion': '2700.0.4',
        'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900',
        'WFWorkflowIcon': {'WFWorkflowIconGlyphNumber': 59808, 'WFWorkflowIconStartColor': 4282601983},
        'WFWorkflowImportQuestions': [], 'WFWorkflowOutputContentItemClasses': [], 'WFWorkflowTypes': [],
        'WFWorkflowHasShortcutInputVariables': True, 'WFWorkflowInputContentItemClasses': ['WFStringContentItem'],
    }, f)
print(len(actions), 'steps for', TYPES)
