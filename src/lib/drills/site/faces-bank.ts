/**
 * Faces: the photographs and stories behind the pymetrics Faces game.
 *
 * pymetrics' patent calls it the Facial Affect Task: "subjects were presented
 * with photographs of men and women displaying different emotions. In some
 * instances, the photographs were presented with a story describing the
 * situation, while other photographs were presented alone." Candidates and
 * prep sites agree on the rest of the format: the same ten words under every
 * photograph (Anger, Determination, Disgust, Fear, Happiness, Hope, Pain,
 * Sadness, Surprise, Puzzlement), seven seconds for a photograph on its own
 * and thirty when a story comes with it, no feedback, and stories that can
 * pull against the face. Nobody has published which photograph set the real
 * game licenses, nor a single story from it, so both halves here are ours.
 *
 * The photographs are posed stock portraits from Pexels, chosen one by one
 * for a readable expression, and served from public/faces. The Pexels
 * licence allows free use without attribution; the photographers are named
 * on the page anyway. The label on each is the expression it was chosen
 * for, and the scored expressions in the real game are reported to be
 * subtle on purpose, so a few of these are too.
 */

export const FACE_EMOTIONS = [
  "anger",
  "determination",
  "disgust",
  "fear",
  "happiness",
  "hope",
  "pain",
  "sadness",
  "surprise",
  "puzzlement",
] as const;

export type FaceEmotion = (typeof FACE_EMOTIONS)[number];

/** The words as they sit under the photograph, in the order candidates report them. */
export const FACE_EMOTION_LABELS: Record<FaceEmotion, string> = {
  anger: "Anger",
  determination: "Determination",
  disgust: "Disgust",
  fear: "Fear",
  happiness: "Happiness",
  hope: "Hope",
  pain: "Pain",
  sadness: "Sadness",
  surprise: "Surprise",
  puzzlement: "Puzzlement",
};

export interface FacePhoto {
  /** File name under public/faces. */
  file: string;
  /** The expression the photograph was chosen for. */
  emotion: FaceEmotion;
  /** Photographer, as credited on Pexels. */
  author: string;
  /** The Pexels photo id, so the source can be found again. */
  pexelsId: number;
}

export const FACE_PHOTO_DIR = "/faces/";

export function facePhotoUrl(photo: FacePhoto): string {
  return `${FACE_PHOTO_DIR}${photo.file}`;
}

export function facePhotoSourceUrl(photo: FacePhoto): string {
  return `https://www.pexels.com/photo/${photo.pexelsId}/`;
}

export const FACE_PHOTOS: readonly FacePhoto[] = [
  { file: "surprise-1.jpg", emotion: "surprise", author: "Andrea Piacquadio", pexelsId: 3777931 },
  { file: "surprise-2.jpg", emotion: "surprise", author: "Krivitskiy", pexelsId: 12644729 },
  { file: "surprise-3.jpg", emotion: "surprise", author: "Engin Akyurt", pexelsId: 10598303 },
  { file: "surprise-4.jpg", emotion: "surprise", author: "Andrea Piacquadio", pexelsId: 3764392 },
  { file: "surprise-5.jpg", emotion: "surprise", author: "Anna Tarazevich", pexelsId: 8066636 },
  { file: "anger-1.jpg", emotion: "anger", author: "Tima Miroshnichenko", pexelsId: 8727518 },
  { file: "anger-2.jpg", emotion: "anger", author: "Pavel Danilyuk", pexelsId: 8637943 },
  { file: "anger-3.jpg", emotion: "anger", author: "Andrea Piacquadio", pexelsId: 3769703 },
  { file: "anger-4.jpg", emotion: "anger", author: "Anna Tarazevich", pexelsId: 5234267 },
  { file: "anger-5.jpg", emotion: "anger", author: "Tima Miroshnichenko", pexelsId: 8727390 },
  { file: "disgust-1.jpg", emotion: "disgust", author: "Polina Zimmerman", pexelsId: 3958836 },
  { file: "disgust-2.jpg", emotion: "disgust", author: "Pavel Danilyuk", pexelsId: 8637946 },
  { file: "disgust-3.jpg", emotion: "disgust", author: "Anna Shvets", pexelsId: 4316720 },
  { file: "disgust-4.jpg", emotion: "disgust", author: "Will Fotografia", pexelsId: 33715997 },
  { file: "fear-1.jpg", emotion: "fear", author: "Ian Panelo", pexelsId: 5009111 },
  { file: "fear-2.jpg", emotion: "fear", author: "MART PRODUCTION", pexelsId: 8458964 },
  { file: "fear-3.jpg", emotion: "fear", author: "Ketut Subiyanto", pexelsId: 4584046 },
  { file: "fear-4.jpg", emotion: "fear", author: "Andrea Piacquadio", pexelsId: 3986935 },
  { file: "fear-5.jpg", emotion: "fear", author: "Krivitskiy", pexelsId: 6471727 },
  { file: "happiness-1.jpg", emotion: "happiness", author: "Ketut Subiyanto", pexelsId: 4584544 },
  { file: "happiness-2.jpg", emotion: "happiness", author: "Andrea Piacquadio", pexelsId: 3907442 },
  { file: "happiness-3.jpg", emotion: "happiness", author: "Andrea Piacquadio", pexelsId: 3812740 },
  { file: "happiness-4.jpg", emotion: "happiness", author: "KG Studios", pexelsId: 19879509 },
  { file: "happiness-5.jpg", emotion: "happiness", author: "Karola G", pexelsId: 6333507 },
  { file: "sadness-1.jpg", emotion: "sadness", author: "Karola G", pexelsId: 4472016 },
  { file: "sadness-2.jpg", emotion: "sadness", author: "Kindel Media", pexelsId: 8173242 },
  { file: "sadness-3.jpg", emotion: "sadness", author: "cottonbro studio", pexelsId: 9063615 },
  { file: "sadness-4.jpg", emotion: "sadness", author: "Pavel Danilyuk", pexelsId: 8638234 },
  { file: "sadness-5.jpg", emotion: "sadness", author: "Liza Summer", pexelsId: 6382719 },
  { file: "pain-1.jpg", emotion: "pain", author: "Karola G", pexelsId: 5207293 },
  { file: "pain-2.jpg", emotion: "pain", author: "Towfiqu barbhuiya", pexelsId: 14624608 },
  { file: "pain-3.jpg", emotion: "pain", author: "Ketut Subiyanto", pexelsId: 4584195 },
  { file: "pain-4.jpg", emotion: "pain", author: "Pavel Danilyuk", pexelsId: 8637917 },
  { file: "pain-5.jpg", emotion: "pain", author: "Kindel Media", pexelsId: 7298597 },
  { file: "puzzlement-1.jpg", emotion: "puzzlement", author: "Ron Lach", pexelsId: 8346921 },
  {
    file: "puzzlement-2.jpg",
    emotion: "puzzlement",
    author: "Tima Miroshnichenko",
    pexelsId: 8727558,
  },
  {
    file: "puzzlement-3.jpg",
    emotion: "puzzlement",
    author: "Tima Miroshnichenko",
    pexelsId: 8727541,
  },
  {
    file: "puzzlement-4.jpg",
    emotion: "puzzlement",
    author: "Tima Miroshnichenko",
    pexelsId: 8727517,
  },
  {
    file: "puzzlement-5.jpg",
    emotion: "puzzlement",
    author: "Polina Zimmerman",
    pexelsId: 3958800,
  },
  { file: "hope-1.jpg", emotion: "hope", author: "Andrea Piacquadio", pexelsId: 3807762 },
  { file: "hope-2.jpg", emotion: "hope", author: "Trukweli", pexelsId: 3000301 },
  { file: "hope-3.jpg", emotion: "hope", author: "Cagri Besli", pexelsId: 18861022 },
  { file: "hope-4.jpg", emotion: "hope", author: "Krivitskiy", pexelsId: 38215427 },
  { file: "hope-5.jpg", emotion: "hope", author: "Bobography", pexelsId: 35016559 },
  {
    file: "determination-1.jpg",
    emotion: "determination",
    author: "SHVETS production",
    pexelsId: 8028354,
  },
  {
    file: "determination-2.jpg",
    emotion: "determination",
    author: "SilverKBlack",
    pexelsId: 39219666,
  },
  {
    file: "determination-3.jpg",
    emotion: "determination",
    author: "Camilo Raw",
    pexelsId: 13940074,
  },
  {
    file: "determination-4.jpg",
    emotion: "determination",
    author: "KPX Visuals",
    pexelsId: 36307502,
  },
  {
    file: "determination-5.jpg",
    emotion: "determination",
    author: "Ambre Vaudry",
    pexelsId: 33661041,
  },
];

/** Photographers, each once, for the credits card. */
export function facePhotoCredits(photos: readonly FacePhoto[] = FACE_PHOTOS): string[] {
  return [...new Set(photos.map((photo) => photo.author))].sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
}

/**
 * The stories: a situation that would produce the expression, written about
 * "they" so any photograph can carry any of them. The real game's stories
 * are described as short and about the situation; none has been published,
 * so these are written to that description.
 */
export const FACE_STORIES: Record<FaceEmotion, readonly string[]> = {
  anger: [
    "They have just found out a colleague presented their work as their own in front of the whole team.",
    "A driver has cut across them at the lights for the second time and then leant on the horn.",
    "They have been on hold for forty minutes and the line has just gone dead.",
    "Their flatmate has taken the rent money and spent it, and has just admitted it.",
  ],
  determination: [
    "They are on the last lap of a race they have trained a year for, two seconds behind the leader.",
    "They failed the exam in June and are about to walk into the resit.",
    "They have been told the deal cannot be done by Friday, and they are going to do it.",
    "The set is 5 to 5 in the third and they have just lost their serve.",
  ],
  disgust: [
    "They have just opened a lunchbox that was left in the office fridge over the summer.",
    "They have found something moving in the salad they were halfway through eating.",
    "They have just been told what the smell in the basement was.",
    "Someone has handed them a used tissue to throw away.",
  ],
  fear: [
    "They are alone in the house at night and have just heard the back door open.",
    "The plane has dropped suddenly and the cabin lights have gone out.",
    "They have just felt something crawl across their neck in the dark.",
    "They are on a ledge, the railing has just given way, and there is nothing to hold.",
  ],
  happiness: [
    "They have just been told they got the job.",
    "An old friend they had lost touch with has just walked into the room.",
    "Their name has just been read out as the winner.",
    "They have opened the envelope and the grades are better than they dared expect.",
  ],
  hope: [
    "The results come out in an hour, and they have done everything they could.",
    "The surgeon has just said the operation went better than expected, and now they wait.",
    "It is the last minute and their team has a free kick on the edge of the box.",
    "They have sent the message and can see that it has been read.",
  ],
  pain: [
    "They have just stubbed their toe hard on the corner of the bed.",
    "A tooth that has ached for a week has just cracked on something hard.",
    "They have caught their hand in the car door.",
    "They have woken with a migraine and someone has just opened the curtains.",
  ],
  sadness: [
    "They have just been told that their dog died while they were away.",
    "They are packing up the flat they shared for five years, alone.",
    "The message says the person they were meant to meet is not coming, and will not be.",
    "They have just watched their child leave for the other side of the world.",
  ],
  surprise: [
    "They walked into what they thought was an empty flat and thirty people shouted happy birthday.",
    "They have just been told the small painting in the hall is worth more than the house.",
    "A stranger has just called them by name in a city where they know nobody.",
    "The quiet colleague they sit next to has just turned out to be the new boss.",
  ],
  puzzlement: [
    "They have read the same paragraph of the contract three times and it still says two different things.",
    "Their keys are in the fridge, and they have no memory of putting them there.",
    "The numbers add up on paper and not on the screen, and they cannot see why.",
    "Everyone else laughed at the joke, and they did not follow it.",
  ],
};

/**
 * Expressions that share facial cues, which is where a story can pull an
 * answer away from the face: wide eyes on fear and surprise, a set jaw on
 * anger and determination, a lifted face on happiness and hope, a screwed
 * up face on pain and disgust, and so on. A story trial that pulls uses one
 * of these as the story's emotion, and either word scores, because which
 * one you go with is the thing the real game is reading.
 */
export const FACE_NEIGHBOURS: Record<FaceEmotion, readonly FaceEmotion[]> = {
  anger: ["determination", "disgust"],
  determination: ["anger", "hope"],
  disgust: ["anger", "pain"],
  fear: ["surprise", "pain"],
  happiness: ["hope", "surprise"],
  hope: ["happiness", "determination"],
  pain: ["disgust", "sadness"],
  sadness: ["pain", "hope"],
  surprise: ["fear", "puzzlement"],
  puzzlement: ["surprise", "disgust"],
};
