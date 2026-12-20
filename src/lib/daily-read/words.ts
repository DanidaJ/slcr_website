import 'server-only';

export interface Entry {
  answer: string;
  category: string;
  hint: string;
  explanation: string;
}

export const words: Entry[] = [
  {
    answer: 'VOXEL',
    category: 'Image formation',
    hint: 'A thicker slice makes me taller without making me wider.',
    explanation: 'A voxel is the volume of tissue represented by a single image pixel.',
  },
  {
    answer: 'CARINA',
    category: 'Chest anatomy',
    hint: 'I mark the fork that an endotracheal tube should stop short of.',
    explanation: 'The carina is the ridge where the trachea divides into the main bronchi.',
  },
  {
    answer: 'STENT',
    category: 'Interventional radiology',
    hint: 'The balloon leaves, but my scaffolding stays.',
    explanation: 'A stent supports a narrowed vessel or duct to keep it open.',
  },
  {
    answer: 'FLAIR',
    category: 'MRI',
    hint: 'I darken the ventricles so bright lesions beside them stand out.',
    explanation: 'FLAIR suppresses free fluid signal on T2-weighted images, highlighting periventricular lesions.',
  },
  {
    answer: 'HALO',
    category: 'Chest imaging',
    hint: 'I give a solid lung nodule a crown of ground glass.',
    explanation: 'The halo sign is ground-glass opacity around a nodule and can reflect local haemorrhage.',
  },
  {
    answer: 'SCAPULA',
    category: 'Musculoskeletal anatomy',
    hint: 'Roll the shoulders forwards to move me off the lung fields.',
    explanation: 'Protracting the shoulders moves each scapula laterally on a PA chest radiograph.',
  },
  {
    answer: 'BOLUS',
    category: 'Contrast imaging',
    hint: 'Track my arrival in the aorta to start the scan on cue.',
    explanation: 'Bolus tracking triggers CT acquisition when contrast enhancement reaches a preset threshold.',
  },
  {
    answer: 'DOPPLER',
    category: 'Ultrasound',
    hint: 'I hear a change in pitch as blood cells pass by.',
    explanation: 'Doppler ultrasound uses frequency shifts to estimate the component of blood velocity along the beam.',
  },
  {
    answer: 'SADDLE',
    category: 'Vascular imaging',
    hint: 'One clot straddles two pulmonary arteries and earns my name.',
    explanation: 'A saddle embolus bridges the bifurcation of the main pulmonary artery.',
  },
  {
    answer: 'PITCH',
    category: 'CT technique',
    hint: 'Double the table travel per turn and I double at fixed beam width.',
    explanation: 'Helical CT pitch is table travel per rotation divided by the total collimated beam width.',
  },

  {
    answer: 'SELLA',
    category: 'Neuroanatomy',
    hint: 'I cradle the pituitary yet can look empty on MRI.',
    explanation: 'An empty sella contains cerebrospinal fluid that flattens the pituitary against its floor.',
  },
  {
    answer: 'SHADOW',
    category: 'Ultrasound',
    hint: 'A bright gallstone leaves me in the dark behind it.',
    explanation: 'An acoustic shadow forms when a structure greatly reduces the sound reaching deeper tissues.',
  },
  {
    answer: 'COIL',
    category: 'Interventional radiology',
    hint: 'I curl up inside an aneurysm to help it clot.',
    explanation: 'An embolisation coil promotes thrombosis within an aneurysm or vessel.',
  },
  {
    answer: 'NODULE',
    category: 'Chest imaging',
    hint: 'Once I grow beyond 3 cm, the report calls me a mass.',
    explanation: 'A pulmonary nodule is a rounded lung opacity measuring up to 3 cm.',
  },
  {
    answer: 'BARIUM',
    category: 'Contrast imaging',
    hint: 'A chalky swallow lets me paint the folds of the oesophagus.',
    explanation: 'Barium sulphate coats the mucosa and absorbs X-rays to outline the digestive tract.',
  },
  {
    answer: 'TALUS',
    category: 'Musculoskeletal anatomy',
    hint: 'My dome fits the ankle mortise, but no muscle attaches to me.',
    explanation: 'The talus transfers weight from the tibia to the foot without direct muscular attachments.',
  },
  {
    answer: 'WINDOW',
    category: 'CT technique',
    hint: 'Narrow me and small differences in attenuation look more dramatic.',
    explanation: 'CT window width sets the range of attenuation values displayed across the greyscale.',
  },
  {
    answer: 'TRACER',
    category: 'Nuclear medicine',
    hint: 'Give me a radioactive label and a camera can follow my journey.',
    explanation: 'The distribution of a radioactive tracer can reveal physiology such as regional blood flow.',
  },
  {
    answer: 'OEDEMA',
    category: 'Musculoskeletal imaging',
    hint: 'I can light up bruised marrow on STIR without a fracture line.',
    explanation: 'Bone marrow oedema typically appears bright on fluid-sensitive MRI and dark on T1-weighted images.',
  },
  {
    answer: 'BIOPSY',
    category: 'Interventional radiology',
    hint: 'The scan picks the spot, but the microscope gets the last word.',
    explanation: 'An image-guided biopsy samples cells or tissue from a targeted abnormality.',
  },

  {
    answer: 'ECHO',
    category: 'Ultrasound',
    hint: 'Time my round trip and you can work out the depth.',
    explanation: 'Ultrasound estimates reflector depth by multiplying echo delay by sound speed and dividing by two.',
  },
  {
    answer: 'AORTA',
    category: 'Vascular anatomy',
    hint: 'I arch over the left main bronchus before heading downstairs.',
    explanation: 'The aorta passes over the left main bronchus and descends beside the thoracic spine.',
  },
  {
    answer: 'GRID',
    category: 'Radiography',
    hint: 'My lead strips turn away rays arriving at the wrong angle.',
    explanation: 'An anti-scatter grid improves radiographic contrast by absorbing scattered X-rays before they reach the detector.',
  },
  {
    answer: 'INFARCT',
    category: 'Vascular imaging',
    hint: 'In the spleen I often point a pale wedge towards the hilum.',
    explanation: 'A splenic infarct typically appears as a peripheral wedge of non-enhancing tissue on contrast CT.',
  },
  {
    answer: 'IODINE',
    category: 'Contrast imaging',
    hint: 'My atomic number is 53 and I make arteries shine on CT.',
    explanation: 'Iodine strongly attenuates X-rays, making vessels containing iodinated contrast appear bright.',
  },
  {
    answer: 'FIBULA',
    category: 'Musculoskeletal anatomy',
    hint: 'An injured ankle may send you looking for a break near my knee end.',
    explanation: 'A Maisonneuve injury combines a proximal fibula fracture with disruption of the ankle syndesmosis.',
  },
  {
    answer: 'GHOST',
    category: 'MRI artefacts',
    hint: 'A beating heart can send copies of me marching across the image.',
    explanation: 'Periodic motion can produce repeated ghost images along the phase-encoding direction.',
  },
  {
    answer: 'ASCITES',
    category: 'Abdominal imaging',
    hint: 'I pool in the pelvis and run along the paracolic gutters.',
    explanation: 'Ascites is abnormal fluid accumulation within the peritoneal cavity.',
  },
  {
    answer: 'SHUNT',
    category: 'Neuroimaging',
    hint: 'Trace me from a brain ventricle to the abdomen to spot a break.',
    explanation: 'A ventriculoperitoneal shunt diverts cerebrospinal fluid into the peritoneal cavity.',
  },
  {
    answer: 'MATRIX',
    category: 'Image formation',
    hint: 'My dimensions are written as rows by columns, not millimetres.',
    explanation: 'At a fixed field of view, a larger image matrix gives smaller pixels.',
  },

  {
    answer: 'HILUM',
    category: 'Chest anatomy',
    hint: 'On a frontal chest film, my left side usually sits higher.',
    explanation: 'The left hilum usually lies higher because the left pulmonary artery arches over its bronchus.',
  },
  {
    answer: 'GAMMA',
    category: 'Nuclear medicine',
    hint: 'I am the Greek letter on the camera that maps a bone scan.',
    explanation: 'A gamma camera detects photons emitted by a radiopharmaceutical to map its distribution.',
  },
  {
    answer: 'CYST',
    category: 'Ultrasound',
    hint: 'When simple, I am dark inside and brighter just beyond.',
    explanation: 'A simple cyst is a thin-walled, fluid-filled structure with no internal echoes and posterior acoustic enhancement.',
  },
  {
    answer: 'GANTRY',
    category: 'CT equipment',
    hint: 'The table slides through my ring while the tube races inside.',
    explanation: 'The CT gantry houses the X-ray tube and detector array around the patient opening.',
  },
  {
    answer: 'LABRUM',
    category: 'Musculoskeletal anatomy',
    hint: 'I deepen the shoulder socket and can tear when the ball escapes.',
    explanation: 'The glenoid labrum is a fibrocartilaginous rim that helps stabilise the shoulder.',
  },
  {
    answer: 'STIR',
    category: 'MRI',
    hint: 'A short inversion time lets me silence fat and spotlight marrow fluid.',
    explanation: 'STIR suppresses fat by timing excitation to coincide with its zero longitudinal magnetisation.',
  },
  {
    answer: 'EMBOLUS',
    category: 'Vascular imaging',
    hint: 'I may start in a calf vein and lodge in a lung artery.',
    explanation: 'An embolus travels through the bloodstream before lodging in a vessel.',
  },
  {
    answer: 'PROBE',
    category: 'Ultrasound',
    hint: 'A layer of gel helps me talk to the skin and listen back.',
    explanation: 'An ultrasound probe converts electrical pulses into sound and returning echoes into electrical signals.',
  },
  {
    answer: 'SCOUT',
    category: 'CT technique',
    hint: 'I take a flat first look to plan a stack of slices.',
    explanation: 'A CT scout is a projection image used to select the scan range.',
  },
  {
    answer: 'CORTEX',
    category: 'Abdominal imaging',
    hint: 'I brighten before the renal pyramids after contrast arrives.',
    explanation: 'The renal cortex enhances more avidly than the medulla during the corticomedullary phase of CT.',
  },

  {
    answer: 'LUMEN',
    category: 'Vascular anatomy',
    hint: 'Plaque crowds me from the walls while contrast fills me from within.',
    explanation: 'The lumen is the channel inside a vessel through which blood flows.',
  },
  {
    answer: 'MOSAIC',
    category: 'Chest imaging',
    hint: 'I turn the lungs into a patchwork of light and dark tiles.',
    explanation: 'Mosaic attenuation on CT can reflect small airway, vascular or infiltrative lung disease.',
  },
  {
    answer: 'FILTER',
    category: 'Radiography',
    hint: 'I harden the beam by taking out its softest photons.',
    explanation: 'An X-ray filter preferentially removes low-energy photons that would mainly increase skin dose.',
  },
  {
    answer: 'SULCUS',
    category: 'Neuroanatomy',
    hint: 'I lie between two gyri and widen as the brain loses volume.',
    explanation: 'A sulcus is a groove in the cerebral surface that contains cerebrospinal fluid.',
  },
  {
    answer: 'KERMA',
    category: 'Radiation physics',
    hint: 'I count energy handed to charged particles per kilogram, often in air.',
    explanation: 'Kerma measures kinetic energy transferred from uncharged radiation to charged particles per unit mass.',
  },
  {
    answer: 'PLAQUE',
    category: 'Vascular imaging',
    hint: 'I build up in artery walls and sometimes turn to calcium.',
    explanation: 'Atherosclerotic plaque can narrow an artery and may contain lipid, fibrous tissue and calcium.',
  },
  {
    answer: 'NEEDLE',
    category: 'Interventional radiology',
    hint: 'In plane you can follow my shaft; out of plane I may be a dot.',
    explanation: 'An in-plane ultrasound approach allows the operator to see the needle shaft and tip together.',
  },
  {
    answer: 'PACS',
    category: 'Imaging informatics',
    hint: 'I replaced the film library and bring old scans to your workstation.',
    explanation: 'A picture archiving and communication system (PACS) stores and distributes medical images.',
  },
  {
    answer: 'PLEURA',
    category: 'Chest anatomy',
    hint: 'One of my layers hugs the lung and the other lines the chest wall.',
    explanation: 'The visceral and parietal pleura normally glide over each other on a thin film of fluid.',
  },
  {
    answer: 'MAGNET',
    category: 'MRI equipment',
    hint: 'Even between scans, I can turn a steel cylinder into a projectile.',
    explanation: 'The main magnet in a superconducting MRI scanner normally remains energised between examinations.',
  },

  {
    answer: 'URETER',
    category: 'Abdominal anatomy',
    hint: 'A stone may catch in me just before I enter the bladder.',
    explanation: 'The ureter narrows at the vesicoureteric junction, a common site of stone impaction.',
  },
  {
    answer: 'NOISE',
    category: 'Image formation',
    hint: 'Count fewer X-ray photons and my grain becomes harder to ignore.',
    explanation: 'Quantum noise becomes more conspicuous as the number of detected photons falls.',
  },
  {
    answer: 'ACINUS',
    category: 'Chest anatomy',
    hint: 'My territory begins where a terminal bronchiole ends.',
    explanation: 'A pulmonary acinus comprises the gas-exchanging airways and alveoli supplied by one terminal bronchiole.',
  },
  {
    answer: 'REFLUX',
    category: 'Paediatric imaging',
    hint: 'On a cystogram I send contrast upstream from the bladder.',
    explanation: 'Vesicoureteric reflux is the backward flow of urine from the bladder into a ureter.',
  },
  {
    answer: 'TESLA',
    category: 'MRI physics',
    hint: 'You may see 1.5 or 3 before my initial on the scanner.',
    explanation: 'The tesla is the SI unit of magnetic flux density used to specify MRI field strength.',
  },
  {
    answer: 'DRAIN',
    category: 'Interventional radiology',
    hint: 'My pigtail sits in a collection while my other end feeds a bag.',
    explanation: 'A percutaneous drain removes fluid through a catheter placed under imaging guidance.',
  },
  {
    answer: 'PATELLA',
    category: 'Musculoskeletal anatomy',
    hint: 'A skyline view shows how I sit in the femoral groove.',
    explanation: 'The skyline radiograph shows the alignment of the patella relative to the femoral trochlea.',
  },
  {
    answer: 'DOSE',
    category: 'Radiation physics',
    hint: 'When absorbed, I am measured in grays; when effective, in sieverts.',
    explanation: 'Absorbed dose measures energy deposited per unit mass, while effective dose accounts for radiation and tissue weighting.',
  },
  {
    answer: 'TARGET',
    category: 'Paediatric imaging',
    hint: 'One loop of bowel inside another draws my bullseye on ultrasound.',
    explanation: 'The target sign of intussusception comes from concentric rings of telescoped bowel seen in cross-section.',
  },
  {
    answer: 'SEPTUM',
    category: 'Chest anatomy',
    hint: 'When thickened, I trace the polygonal edge of a lung lobule.',
    explanation: 'An interlobular septum separates secondary pulmonary lobules and contains pulmonary veins and lymphatics.',
  },
];
