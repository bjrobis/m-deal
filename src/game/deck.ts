import { Card, PropertyColor } from '../types/game';

export function createStandardDeck(): Card[] {
  const cards: Card[] = [];
  let idCounter = 1;

  const nextId = () => `c_${idCounter++}`;

  // 1. STANDARD PROPERTIES (28 cards)
  // Brown (2)
  cards.push({
    id: nextId(),
    name: 'Mediterranean Avenue',
    type: 'property',
    value: 1,
    color: 'brown',
    description: 'Brown Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Baltic Avenue',
    type: 'property',
    value: 1,
    color: 'brown',
    description: 'Brown Property Card',
  });

  // Dark Blue (2)
  cards.push({
    id: nextId(),
    name: 'Boardwalk',
    type: 'property',
    value: 4,
    color: 'dark_blue',
    description: 'Dark Blue Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Park Place',
    type: 'property',
    value: 4,
    color: 'dark_blue',
    description: 'Dark Blue Property Card',
  });

  // Green (3)
  cards.push({
    id: nextId(),
    name: 'North Carolina Avenue',
    type: 'property',
    value: 4,
    color: 'green',
    description: 'Green Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Pacific Avenue',
    type: 'property',
    value: 4,
    color: 'green',
    description: 'Green Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Pennsylvania Avenue',
    type: 'property',
    value: 4,
    color: 'green',
    description: 'Green Property Card',
  });

  // Light Blue (3)
  cards.push({
    id: nextId(),
    name: 'Connecticut Avenue',
    type: 'property',
    value: 1,
    color: 'light_blue',
    description: 'Light Blue Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Oriental Avenue',
    type: 'property',
    value: 1,
    color: 'light_blue',
    description: 'Light Blue Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Vermont Avenue',
    type: 'property',
    value: 1,
    color: 'light_blue',
    description: 'Light Blue Property Card',
  });

  // Orange (3)
  cards.push({
    id: nextId(),
    name: 'New York Avenue',
    type: 'property',
    value: 2,
    color: 'orange',
    description: 'Orange Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'St. James Place',
    type: 'property',
    value: 2,
    color: 'orange',
    description: 'Orange Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Tennessee Avenue',
    type: 'property',
    value: 2,
    color: 'orange',
    description: 'Orange Property Card',
  });

  // Pink (3)
  cards.push({
    id: nextId(),
    name: 'St. Charles Place',
    type: 'property',
    value: 2,
    color: 'pink',
    description: 'Pink Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'States Avenue',
    type: 'property',
    value: 2,
    color: 'pink',
    description: 'Pink Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Virginia Avenue',
    type: 'property',
    value: 2,
    color: 'pink',
    description: 'Pink Property Card',
  });

  // Red (3)
  cards.push({
    id: nextId(),
    name: 'Illinois Avenue',
    type: 'property',
    value: 3,
    color: 'red',
    description: 'Red Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Indiana Avenue',
    type: 'property',
    value: 3,
    color: 'red',
    description: 'Red Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Kentucky Avenue',
    type: 'property',
    value: 3,
    color: 'red',
    description: 'Red Property Card',
  });

  // Railroad (4)
  cards.push({
    id: nextId(),
    name: 'Short Line Railroad',
    type: 'property',
    value: 2,
    color: 'railroad',
    description: 'Railroad Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'B. & O. Railroad',
    type: 'property',
    value: 2,
    color: 'railroad',
    description: 'Railroad Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Reading Railroad',
    type: 'property',
    value: 2,
    color: 'railroad',
    description: 'Railroad Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Pennsylvania Railroad',
    type: 'property',
    value: 2,
    color: 'railroad',
    description: 'Railroad Property Card',
  });

  // Utility (2)
  cards.push({
    id: nextId(),
    name: 'Electric Company',
    type: 'property',
    value: 2,
    color: 'utility',
    description: 'Utility Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Water Works',
    type: 'property',
    value: 2,
    color: 'utility',
    description: 'Utility Property Card',
  });

  // Yellow (3)
  cards.push({
    id: nextId(),
    name: 'Atlantic Avenue',
    type: 'property',
    value: 3,
    color: 'yellow',
    description: 'Yellow Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Ventnor Avenue',
    type: 'property',
    value: 3,
    color: 'yellow',
    description: 'Yellow Property Card',
  });
  cards.push({
    id: nextId(),
    name: 'Marvin Gardens',
    type: 'property',
    value: 3,
    color: 'yellow',
    description: 'Yellow Property Card',
  });

  // 2. PROPERTY WILDCARDS (11 cards)
  // 2 x Multi-Color Property Wildcards
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Property Wildcard (Any Color)',
      type: 'wildcard',
      value: 0,
      isAllColorWildcard: true,
      wildColors: [
        'brown',
        'dark_blue',
        'green',
        'light_blue',
        'orange',
        'pink',
        'red',
        'railroad',
        'utility',
        'yellow',
      ],
      selectedColor: 'dark_blue',
      description: 'Can be used as any property color. Switch anytime on your turn.',
    });
  }

  // 2 x Dark Blue & Green
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Property Wildcard (Dark Blue / Green)',
      type: 'wildcard',
      value: 4,
      wildColors: ['dark_blue', 'green'],
      selectedColor: 'dark_blue',
      description: 'Can be used as Dark Blue or Green property.',
    });
  }

  // 2 x Light Blue & Brown
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Property Wildcard (Light Blue / Brown)',
      type: 'wildcard',
      value: 1,
      wildColors: ['light_blue', 'brown'],
      selectedColor: 'light_blue',
      description: 'Can be used as Light Blue or Brown property.',
    });
  }

  // 2 x Pink & Orange
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Property Wildcard (Pink / Orange)',
      type: 'wildcard',
      value: 2,
      wildColors: ['pink', 'orange'],
      selectedColor: 'orange',
      description: 'Can be used as Pink or Orange property.',
    });
  }

  // 2 x Red & Yellow
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Property Wildcard (Red / Yellow)',
      type: 'wildcard',
      value: 3,
      wildColors: ['red', 'yellow'],
      selectedColor: 'red',
      description: 'Can be used as Red or Yellow property.',
    });
  }

  // 1 x Railroad & Utility
  cards.push({
    id: nextId(),
    name: 'Property Wildcard (Railroad / Utility)',
    type: 'wildcard',
    value: 2,
    wildColors: ['railroad', 'utility'],
    selectedColor: 'railroad',
    description: 'Can be used as Railroad or Utility property.',
  });

  // 3. RENT CARDS (13 cards)
  // 2 x Multi-Color Wild Rent (charges 1 player, any color set you own)
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Wild Rent',
      type: 'rent',
      value: 3,
      isWildRent: true,
      description: 'Force any ONE player to pay rent on any color property set you own.',
    });
  }

  // 2 x Dark Blue & Green Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Rent: Dark Blue / Green',
      type: 'rent',
      value: 1,
      rentColors: ['dark_blue', 'green'],
      description: 'All players pay rent for either Dark Blue or Green properties you own.',
    });
  }

  // 2 x Light Blue & Brown Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Rent: Light Blue / Brown',
      type: 'rent',
      value: 1,
      rentColors: ['light_blue', 'brown'],
      description: 'All players pay rent for either Light Blue or Brown properties you own.',
    });
  }

  // 2 x Pink & Orange Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Rent: Pink / Orange',
      type: 'rent',
      value: 1,
      rentColors: ['pink', 'orange'],
      description: 'All players pay rent for either Pink or Orange properties you own.',
    });
  }

  // 2 x Red & Yellow Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Rent: Red / Yellow',
      type: 'rent',
      value: 1,
      rentColors: ['red', 'yellow'],
      description: 'All players pay rent for either Red or Yellow properties you own.',
    });
  }

  // 2 x Railroad & Utility Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Rent: Railroad / Utility',
      type: 'rent',
      value: 1,
      rentColors: ['railroad', 'utility'],
      description: 'All players pay rent for either Railroad or Utility properties you own.',
    });
  }

  // 1 x Green & Railroad Rent
  cards.push({
    id: nextId(),
    name: 'Rent: Railroad / Green',
    type: 'rent',
    value: 1,
    rentColors: ['railroad', 'green'],
    description: 'All players pay rent for either Railroad or Green properties you own.',
  });

  // 4. ACTION CARDS (34 cards)
  // 2 x Deal Breaker
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Deal Breaker',
      type: 'action',
      actionType: 'deal_breaker',
      value: 5,
      description: 'Steal a COMPLETE set of properties from any player, including any houses or hotels.',
    });
  }

  // 3 x Just Say No
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: 'Just Say No',
      type: 'action',
      actionType: 'just_say_no',
      value: 4,
      description: 'Use at any time to cancel an action card played against you.',
    });
  }

  // 3 x Sly Deal
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: 'Sly Deal',
      type: 'action',
      actionType: 'sly_deal',
      value: 3,
      description: 'Steal a single property card from an opponent (cannot be part of a full set).',
    });
  }

  // 3 x Forced Deal
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: 'Forced Deal',
      type: 'action',
      actionType: 'forced_deal',
      value: 3,
      description: 'Swap any one of your property cards for any one of an opponent’s (neither can be part of full set).',
    });
  }

  // 3 x Debt Collector
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: 'Debt Collector',
      type: 'action',
      actionType: 'debt_collector',
      value: 5,
      description: 'Force any ONE player to pay you $5M in cash or property.',
    });
  }

  // 3 x It\'s My Birthday
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: "It's My Birthday",
      type: 'action',
      actionType: 'its_my_birthday',
      value: 2,
      description: 'ALL players must pay you $2M in cash or property as a gift.',
    });
  }

  // 10 x Pass Go
  for (let i = 0; i < 10; i++) {
    cards.push({
      id: nextId(),
      name: 'Pass Go',
      type: 'action',
      actionType: 'pass_go',
      value: 1,
      description: 'Draw 2 extra cards immediately.',
    });
  }

  // 3 x House
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: 'House',
      type: 'building',
      actionType: 'house',
      value: 3,
      description: 'Add to any completed set (except Railroads & Utilities) to increase rent by $3M.',
    });
  }

  // 2 x Hotel
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Hotel',
      type: 'building',
      actionType: 'hotel',
      value: 4,
      description: 'Add to any completed set that already has a House to increase rent by an extra $4M.',
    });
  }

  // 2 x Double The Rent
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: 'Double The Rent',
      type: 'action',
      actionType: 'double_the_rent',
      value: 1,
      description: 'Play with a Rent card to double the total rent owed!',
    });
  }

  // 5. MONEY CARDS (20 cards)
  // 1 x $10M
  cards.push({
    id: nextId(),
    name: '$10M Cash',
    type: 'money',
    value: 10,
    description: 'Bank $10M cash into your bank pile.',
  });

  // 2 x $5M
  for (let i = 0; i < 2; i++) {
    cards.push({
      id: nextId(),
      name: '$5M Cash',
      type: 'money',
      value: 5,
      description: 'Bank $5M cash into your bank pile.',
    });
  }

  // 3 x $4M
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: '$4M Cash',
      type: 'money',
      value: 4,
      description: 'Bank $4M cash into your bank pile.',
    });
  }

  // 3 x $3M
  for (let i = 0; i < 3; i++) {
    cards.push({
      id: nextId(),
      name: '$3M Cash',
      type: 'money',
      value: 3,
      description: 'Bank $3M cash into your bank pile.',
    });
  }

  // 5 x $2M
  for (let i = 0; i < 5; i++) {
    cards.push({
      id: nextId(),
      name: '$2M Cash',
      type: 'money',
      value: 2,
      description: 'Bank $2M cash into your bank pile.',
    });
  }

  // 6 x $1M
  for (let i = 0; i < 6; i++) {
    cards.push({
      id: nextId(),
      name: '$1M Cash',
      type: 'money',
      value: 1,
      description: 'Bank $1M cash into your bank pile.',
    });
  }

  return cards;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
