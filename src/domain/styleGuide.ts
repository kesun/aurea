export const flexibleTops = ['Zip-up top', 'Hoodie', 'Sweatshirt', 'Cardigan', 'Sweater', 'Knitwear']
// Option order is shared by the editor, field guides and styling scores.
export const attributes = {
  'Weather protection': {
    description: 'How well the outer surface keeps rain out.',
    options: {
      'Dry only': 'Best in dry weather.',
      'Water resistant': 'Handles splashes or light rain.',
      Waterproof: 'Designed to keep rain from soaking through.',
    },
  },
  'Fabric weight': {
    description: 'How substantial the material feels in your hand. A light fabric can still be warm.',
    options: {
      Light: 'Thin and airy.',
      Medium: 'Has some body without feeling heavy.',
      Heavy: 'Dense or substantial, like thick denim.',
    },
  },
  'Layer role': {
    description: 'Defaults to Either for ' + flexibleTops.join(', ') + '. Other tops default to Base layer.',
    options: {
      'Base layer': 'Wear directly against the body, under an optional mid layer.',
      'Mid layer': 'Wear over another top, such as a camisole, with room for a coat on top.',
      Either: 'Wear alone or over a lighter top. Fit and fabric weight still limit what can go underneath.',
    },
  },
  'Intended use': {
    description: 'How you wear this piece. Stretch alone does not make leggings activewear.',
    options: {
      Everyday: 'Primarily for daily outfits.',
      Activewear: 'Designed for exercise. Pairs with other activewear.',
      Versatile: 'Works equally well for exercise and everyday wear.',
    },
  },
  Stretch: {
    description: 'How much the fabric gives when you move.',
    options: {
      None: 'Keeps its shape when pulled.',
      Some: 'Gives a little for movement.',
      High: 'Stretches freely, like leggings.',
    },
  },
  'Shaft height': {
    description: 'Where the top of a boot reaches on your leg.',
    options: {
      Ankle: 'At or just above the ankle.',
      'Mid calf': 'Partway up the calf.',
      Knee: 'Just below or at the knee.',
      'Over knee': 'Extends above the knee.',
    },
  },
  Formality: {
    description:
      'How dressed up the item feels. Auréa uses this to suggest occasions when you leave them blank.',
    options: {
      Casual: 'Relaxed everyday wear.',
      'Smart casual': 'Neat separates or a polished daytime look.',
      Business: 'Professional workplace attire.',
      Cocktail: 'Dressy social or party wear.',
      Formal: 'Dressed-up ceremonies or evening events.',
      'Black tie': 'A gala or similarly strict evening dress code.',
    },
  },
  'Visual prominence': {
    description: 'How much attention the item draws in a look.',
    options: {
      Subtle: 'Blends into the look.',
      Moderate: 'Adds a noticeable accent.',
      Statement: 'Acts as the focal point.',
    },
  },
  Pattern: {
    description: 'The main design across the surface.',
    options: {
      Abstract: 'Nonrepresentational shapes or marks.',
      Animal: 'Animal markings such as leopard spots.',
      Check: 'Checks, plaid or gingham.',
      Floral: 'Flowers or foliage.',
      Graphic: 'A picture, logo or lettering.',
      Lace: 'Openwork or a lace motif.',
      'Polka dot': 'Repeated round dots.',
      Solid: 'One even colour.',
      Stripe: 'Parallel lines.',
      Other: 'Another design.',
    },
  },
  Warmth: {
    description: 'How much heat the item retains when worn.',
    options: {
      'Very light': 'Barely insulates, like a sheer layer.',
      Light: 'A thin layer for mild weather.',
      Medium: 'Everyday insulation, like a sweatshirt.',
      Warm: 'A thick knit or winter layer.',
      'Very warm': 'Heavy insulation for cold conditions.',
    },
  },
  Comfort: {
    description: 'How it feels over the time you expect to wear it.',
    options: {
      Low: 'Best for short periods.',
      Medium: 'Comfortable with occasional adjustments.',
      High: 'Easy to wear for hours.',
    },
  },
  Temperature: {
    description: 'The colour’s undertone. Auto estimates it when the item has a single colour.',
    options: {
      Cool: 'Leans blue, violet or blue-pink.',
      Neutral: 'Balanced or without a strong undertone.',
      Warm: 'Leans yellow, peach or golden.',
    },
  },
  Intensity: {
    description: 'How vivid the colour looks. Auto estimates it from a single colour.',
    options: {
      Muted: 'Soft, greyed or dusty.',
      Moderate: 'Clear colour with moderate saturation.',
      Vibrant: 'Bright, strongly saturated colour.',
    },
  },
  Neckline: {
    description: 'The shape of the opening around the neck and shoulders.',
    options: {
      Boat: 'Wide and shallow across the collarbones.',
      Collared: 'A folded or standing collar.',
      Crew: 'Round and close to the neck.',
      Halter: 'Straps fasten behind the neck.',
      High: 'Rises up the neck.',
      'Off shoulder': 'Sits below the shoulders.',
      Scoop: 'A deep rounded opening.',
      Square: 'A straight front with angular corners.',
      Strapless: 'No shoulder straps.',
      Sweetheart: 'Two curves with a central dip.',
      'V-neck': 'Slopes to a point in front.',
      Wrap: 'Overlapping panels cross the chest.',
    },
  },
  Sleeves: {
    description: 'Where the sleeve ends on your arm.',
    options: {
      Sleeveless: 'Leaves the arms bare.',
      Short: 'Ends on the upper arm.',
      Elbow: 'Reaches the elbow.',
      'Three-quarter': 'Ends between elbow and wrist.',
      Long: 'Reaches the wrist or farther.',
    },
  },
  Fit: {
    description: 'How closely the garment follows the body.',
    options: {
      Fitted: 'Sits close to the body.',
      Regular: 'Follows the body with a little ease.',
      Relaxed: 'Leaves extra room for movement.',
      Oversized: 'Deliberately loose and roomy.',
    },
  },
  Length: {
    description: 'Where the hem falls when worn. Use the landmarks that suit the garment.',
    options: {
      Cropped: 'Above the waist on a top, or deliberately shortened legs on trousers.',
      Waist: 'At the natural waist.',
      Hip: 'At the hips.',
      Longline: 'Below the hips on a top or jacket.',
      Mini: 'High to mid-thigh.',
      'Above knee': 'Lower thigh, clear of the knee.',
      Knee: 'At the knee.',
      Midi: 'Below the knee to mid-calf.',
      Ankle: 'At the ankle.',
      Maxi: 'A skirt or dress that skims the feet.',
      Full: 'Full-length trousers or a floor-length hem.',
    },
  },
  Silhouette: {
    description: 'The outline or cut that most defines the garment.',
    options: {
      'A-line': 'Widens gradually towards the hem.',
      Bodycon: 'Hugs the body throughout.',
      Empire: 'Waist seam just below the bust.',
      'Fit and flare': 'Fitted bodice with a skirt that spreads from the waist.',
      Flared: 'Widens noticeably towards the hem.',
      Mermaid: 'Fitted to the knees, then flares out.',
      Pencil: 'Narrow skirt tapering towards the hem.',
      Pleated: 'Folds create shape and movement.',
      Sheath: 'Close, tailored outline with little flare.',
      Slim: 'Narrow cut with slight ease.',
      Straight: 'Similar width from top to bottom.',
      Wide: 'Generous width through the legs or skirt.',
      Wrap: 'One panel crosses over another.',
    },
  },
  Volume: {
    description: 'How much space the garment takes up around you.',
    options: {
      Slim: 'Falls close to the body.',
      Moderate: 'Some fullness or drape.',
      Full: 'Spreads out, gathers or billows.',
    },
  },
  Rise: {
    description: 'Where the waistband sits on your torso.',
    options: {
      Low: 'On or near the hips.',
      Mid: 'Between hips and natural waist.',
      High: 'At or above the natural waist.',
    },
  },
  Layering: {
    description: 'What fits comfortably underneath when fastened.',
    options: {
      'Close fit': 'Little space for extra layers.',
      'Room for a light top': 'Fits over a shirt or thin top.',
      'Room for knitwear': 'Fits over a thicker sweater.',
    },
  },
  'Heel height': {
    description: 'How far the heel lifts the back of your foot relative to the front.',
    options: {
      Flat: 'Little or no lift.',
      Low: 'A slight lift, like a kitten heel.',
      Mid: 'A moderate lift.',
      High: 'A steep lift.',
      'Very high': 'An especially steep lift.',
    },
  },
  Toe: {
    description: 'The shape or opening at the front of the shoe.',
    options: {
      Almond: 'Gently tapers to a rounded tip.',
      Open: 'Leaves toes visible.',
      Pointed: 'Narrows to a sharp tip.',
      Round: 'Curved and roomy at the front.',
      Square: 'A flat front with distinct corners.',
    },
  },
  Capacity: {
    description: 'How much the bag can comfortably carry.',
    options: {
      Mini: 'A few small essentials.',
      Small: 'Phone, keys and wallet.',
      Medium: 'Daily essentials plus extras like a book.',
      Large: 'Room for bulky items or several layers.',
    },
  },
  Carry: {
    description: 'How you usually wear or hold the bag.',
    options: {
      Back: 'Worn on the back.',
      Crossbody: 'Strap crosses the torso.',
      Handheld: 'By a handle or as a clutch.',
      Shoulder: 'Hangs from one shoulder.',
      Waist: 'Fastens around the waist.',
    },
  },
  Hardware: {
    description: 'The main finish on visible buckles, clasps, zips or metal fittings.',
    options: {
      None: 'No visible hardware.',
      Black: 'Blackened or black finish.',
      Bronze: 'Warm brown metal.',
      Gold: 'Yellow-gold finish.',
      Mixed: 'Several finishes together.',
      'Rose gold': 'Pink-gold finish.',
      Silver: 'Cool silver-tone finish.',
    },
  },
  Attachment: {
    description: 'How the piece fastens to hair or the ear.',
    options: {
      Band: 'A band wraps around the head.',
      Clip: 'Spring jaws grip hair.',
      'Clip-on': 'A clamp grips the earlobe.',
      Comb: 'Teeth slide into hair.',
      Elastic: 'A stretchy loop holds hair.',
      Hook: 'A curved wire passes through a piercing.',
      Hoop: 'A ring passes through the ear.',
      Pin: 'Prongs slide through hair.',
      Post: 'A straight stud fits through a piercing.',
      Stick: 'A rigid shaft threads through a twist.',
      Tie: 'Ends knot or wrap together.',
      Other: 'Another fastening method.',
    },
  },
  Hold: {
    description: 'How much hair the accessory can secure on its own.',
    options: {
      Decorative: 'Adds detail to a style held by something else.',
      'Small section': 'Secures bangs or a small lock.',
      'Full updo': 'Supports a whole bun or twist.',
    },
  },
  Decoration: {
    description:
      'The most noticeable ornament. For hair accessories, choose the fastening separately under Item type.',
    options: {
      Plain: 'No added ornament.',
      Beads: 'Small threaded or attached beads.',
      Bow: 'Tied loops and tails.',
      Butterfly: 'A butterfly motif.',
      Charm: 'A hanging ornament.',
      Crystal: 'Faceted stones or rhinestones.',
      Embroidery: 'A stitched design.',
      Feather: 'Plumes or feather trim.',
      Flower: 'A floral ornament.',
      Gold: 'Gold-tone ornament.',
      Knot: 'A tied or twisted knot.',
      Lace: 'Openwork trim.',
      Pearl: 'Pearls or pearl-like beads.',
      Ribbon: 'A strip or trailing ribbon.',
      Ruffle: 'Gathered or wavy trim.',
      Sequins: 'Small reflective discs.',
      Silver: 'Silver-tone ornament.',
      Other: 'Another embellishment.',
    },
  },
  'Jewellery length': {
    description:
      'Use the first three choices for earrings and the rest for necklaces. Judge where the piece ends when worn.',
    options: {
      Stud: 'Sits on the earlobe.',
      'Short drop': 'Hangs just below the lobe.',
      'Long drop': 'Extends towards the jaw or shoulder.',
      Choker: 'Fits closely around the neck.',
      Collarbone: 'Rests at the collarbones.',
      Pendant: 'A focal piece hangs on the upper chest.',
      Long: 'Falls farther down the chest.',
    },
  },
  'Layer friendly': {
    description: 'Whether this piece works alongside other jewellery.',
    options: { No: 'Works best worn alone.', Yes: 'Stacks or layers without crowding or tangling.' },
  },
  Coverage: {
    description: 'How much skin shows through the hosiery.',
    options: {
      Sheer: 'Skin clearly shows through.',
      'Semi-sheer': 'Partly translucent.',
      Opaque: 'Little or no skin shows through.',
    },
  },
  Frame: {
    description: 'The main outline of the lenses.',
    options: {
      'Cat eye': 'Outer corners sweep upwards.',
      Oval: 'Elongated curves.',
      Rectangle: 'Wider than tall with angular corners.',
      Round: 'Circular lenses.',
      Square: 'Similar height and width with defined corners.',
      Other: 'Another shape.',
    },
  },
  'Frame weight': {
    description: 'How substantial the rims look on your face.',
    options: {
      Fine: 'Thin wire or barely visible rims.',
      Medium: 'Clearly defined rims.',
      Bold: 'Thick or prominent rims.',
    },
  },
  Width: {
    description: 'How broad the piece is across its shorter dimension.',
    options: {
      Narrow: 'A slim strip.',
      Medium: 'A standard everyday width.',
      Wide: 'A broad band or generous expanse of fabric.',
    },
  },
  'Hair friendly': {
    description: 'Whether the scarf can double as a hair accessory.',
    options: {
      No: 'Keep it for outfits only.',
      Yes: 'Can tie securely around hair and appear in hairstyle suggestions.',
    },
  },
  'Sock height': {
    description: 'How far up the leg the hosiery reaches.',
    options: {
      Ankle: 'Ends around the ankle.',
      Crew: 'Ends partway up the calf.',
      Knee: 'Reaches just below the knee.',
      'Over knee': 'Extends up the thigh.',
      Full: 'Covers the legs to the waist.',
    },
  },
  Brim: {
    description: 'How far the edge of the hat projects from the crown.',
    options: {
      None: 'No projecting edge.',
      Narrow: 'A short projecting edge.',
      Wide: 'A broad edge that shades more of the face.',
    },
  },
}
export const styleGuide = {
  ...attributes,
  Aesthetics: {
    description:
      'Follow your impression of the piece. A velvet bow can feel both coquette and edgy. Tap or drag each slider independently, from the far left for no match to the far right for a perfect match.',
    options: {
      Academia:
        'A scholarly, library feel. Think tweed blazers, pleated wool skirts, loafers and deep brown tones.',
      Balletcore:
        'Inspired by ballet rehearsal clothes. Look for wrap tops, satin ribbons, soft knits and ballet flats.',
      Bohemian: 'Free-flowing and textured. Think tiered skirts, crochet, fringe and layers of beads.',
      Bold: 'Draws the eye immediately through strong colour, striking contrast or an exaggerated shape.',
      Coquette:
        'Playful and flirtatious. Tiny bows, lace edging, pearl buttons or a ribbon at the neckline can give this impression.',
      Cottagecore:
        'Evokes a country garden. Think small floral prints, gingham, smocking and puffed cotton sleeves.',
      Edgy: 'Has a rebellious bite. Heavy buckles, exposed zips, torn edges or an asymmetric cut can give even a soft piece an edge.',
      Elegant:
        'Feels refined and composed. Look for graceful proportions, precise tailoring or fabric that drapes smoothly.',
      Fairytale:
        'Feels enchanted or otherworldly. Sheer layers, trailing sleeves, embroidered vines and scattered shimmer suggest a storybook world.',
      Goth: 'Dark and theatrical, often with black lace, velvet, corset lacing or ornate silver jewellery.',
      Minimalist:
        'Relies on a few deliberate lines, simple shapes and uncluttered surfaces. A plain sculptural cuff is a good example.',
      Natural:
        'Feels earthy and relaxed. Think linen texture, soft cotton, wood, warm browns and leafy greens.',
      Parisian:
        'An understated mix of tailored and casual pieces, like a trench coat over stripes with straight jeans.',
      Preppy:
        'Sporty, polished campus style. Think polo collars, cable knits, crisp pleats and contrast piping.',
      Princess:
        'Has a regal, dressed-up quality. Look for a fitted bodice, full skirt, jewelled trim or a tiara-like headband.',
      Romantic: 'Soft and dreamy, with draped necklines, flowing fabrics, delicate florals or loose ruffles.',
      'Soft glam':
        'Polished with a gentle glow. Think satin sheen, softly blended colour, luminous skin and subtle sparkle.',
      Streetwear:
        'Casual pieces with roots in skate, music and sports culture. Think oversized hoodies, graphic tees and chunky trainers.',
      Vintage:
        'Recalls a particular past era, like a 1950s circle skirt or 1970s flares. A newly made piece can feel vintage too.',
      Y2K: 'Playful turn-of-the-millennium style. Think low rises, tiny shoulder bags, glossy finishes and butterfly clips.',
    },
  },
  Availability: {
    description: 'Whether Auréa can suggest the item for an outfit or hairstyle.',
    options: {
      Available: 'Ready to wear and include in suggestions.',
      'In laundry': 'Excluded until you mark it available again.',
      'Set aside': 'Kept in the collection but excluded from suggestions.',
    },
  },
}
