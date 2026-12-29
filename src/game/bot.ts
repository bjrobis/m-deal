import { GameState, Player, Card, PropertyColor } from '../types/game';
import {
  playCardToBank,
  playPropertyCard,
  playBuilding,
  playPassGo,
  playActionCard,
  handleDefense,
  payDebt,
  discardCard,
  endTurn,
} from './engine';

export function runBotAction(
  gameState: GameState,
  deck: Card[],
  botId: string
): { state: GameState; deck: Card[]; acted: boolean } {
  const bot = gameState.players.find((p) => p.id === botId);
  if (!bot || !bot.isBot) return { state: gameState, deck, acted: false };

  // 1. Check if Bot is defending against a pending action
  if (gameState.pendingAction) {
    const action = gameState.pendingAction;
    if (action.defendingPlayerId === botId) {
      if (action.status === 'waiting_defense') {
        const noCard = bot.hand.find((c) => c.actionType === 'just_say_no');
        if (noCard) {
          const updated = handleDefense(gameState, botId, true, noCard.id);
          return { state: updated, deck, acted: true };
        } else {
          const updated = handleDefense(gameState, botId, false);
          return { state: updated, deck, acted: true };
        }
      } else if (action.status === 'waiting_payment') {
        // Must pay debt
        const owed = action.rentAmount || 2;
        let selectedBankIds: string[] = [];
        let selectedPropIds: { setId: string; cardId: string }[] = [];
        let accumulated = 0;

        // Use bank first
        for (const card of bot.bank) {
          if (accumulated < owed) {
            selectedBankIds.push(card.id);
            accumulated += card.value;
          }
        }

        // If not enough, use incomplete property cards
        if (accumulated < owed) {
          for (const set of bot.propertySets) {
            if (!set.isComplete) {
              for (const card of set.cards) {
                if (accumulated < owed) {
                  selectedPropIds.push({ setId: set.id, cardId: card.id });
                  accumulated += card.value;
                }
              }
            }
          }
        }

        // If still not enough, use complete set cards if needed
        if (accumulated < owed) {
          for (const set of bot.propertySets) {
            if (set.isComplete) {
              for (const card of set.cards) {
                if (accumulated < owed) {
                  selectedPropIds.push({ setId: set.id, cardId: card.id });
                  accumulated += card.value;
                }
              }
            }
          }
        }

        const updated = payDebt(gameState, botId, {
          bankCardIds: selectedBankIds,
          propertyCardIds: selectedPropIds,
        });
        return { state: updated, deck, acted: true };
      }
    }
    return { state: gameState, deck, acted: false };
  }

  // 2. Check if it is the Bot's turn
  const activePlayer = gameState.players[gameState.activePlayerIndex];
  if (!activePlayer || activePlayer.id !== botId) {
    return { state: gameState, deck, acted: false };
  }

  // If bot needs to discard down to 7 cards
  if (bot.hand.length > 7 && gameState.turnPlaysRemaining === 0) {
    // Discard lowest value card
    const sortedHand = [...bot.hand].sort((a, b) => a.value - b.value);
    const toDiscard = sortedHand[0];
    const updated = discardCard(gameState, botId, toDiscard.id);
    return { state: updated, deck, acted: true };
  }

  // If bot has plays remaining
  if (gameState.turnPlaysRemaining > 0 && bot.hand.length > 0) {
    // Strategy Priority 1: Check for Deal Breaker
    const dealBreaker = bot.hand.find((c) => c.actionType === 'deal_breaker');
    if (dealBreaker) {
      // Find an opponent with a complete set
      for (const opponent of gameState.players) {
        if (opponent.id !== botId) {
          const completeSet = opponent.propertySets.find((s) => s.isComplete);
          if (completeSet) {
            const updated = playActionCard(gameState, botId, dealBreaker.id, {
              targetPlayerId: opponent.id,
              stolenSetId: completeSet.id,
            });
            return { state: updated, deck, acted: true };
          }
        }
      }
    }

    // Strategy Priority 2: Pass Go
    const passGo = bot.hand.find((c) => c.actionType === 'pass_go');
    if (passGo) {
      const res = playPassGo(gameState, deck, botId, passGo.id);
      return { state: res.state, deck: res.deck, acted: true };
    }

    // Strategy Priority 3: Play House or Hotel
    const hotelCard = bot.hand.find((c) => c.actionType === 'hotel');
    if (hotelCard) {
      const eligibleSet = bot.propertySets.find(
        (s) => s.isComplete && s.hasHouse && !s.hasHotel && s.color !== 'railroad' && s.color !== 'utility'
      );
      if (eligibleSet) {
        const updated = playBuilding(gameState, botId, hotelCard.id, eligibleSet.id);
        return { state: updated, deck, acted: true };
      }
    }

    const houseCard = bot.hand.find((c) => c.actionType === 'house');
    if (houseCard) {
      const eligibleSet = bot.propertySets.find(
        (s) => s.isComplete && !s.hasHouse && s.color !== 'railroad' && s.color !== 'utility'
      );
      if (eligibleSet) {
        const updated = playBuilding(gameState, botId, houseCard.id, eligibleSet.id);
        return { state: updated, deck, acted: true };
      }
    }

    // Strategy Priority 4: Play Property or Wildcard
    const propertyCard = bot.hand.find((c) => c.type === 'property' || c.type === 'wildcard');
    if (propertyCard) {
      let chosenColor: PropertyColor | undefined = undefined;
      if (propertyCard.type === 'wildcard' && propertyCard.wildColors) {
        chosenColor = propertyCard.wildColors[0];
      }
      const updated = playPropertyCard(gameState, botId, propertyCard.id, undefined, chosenColor);
      return { state: updated, deck, acted: true };
    }

    // Strategy Priority 5: Rent cards
    const rentCard = bot.hand.find((c) => c.type === 'rent');
    if (rentCard) {
      // Find a matching set we own
      let eligibleSet = bot.propertySets.find((s) => s.cards.length > 0);
      if (rentCard.rentColors) {
        eligibleSet = bot.propertySets.find((s) => rentCard.rentColors!.includes(s.color));
      }
      if (eligibleSet) {
        const otherPlayers = gameState.players.filter((p) => p.id !== botId);
        const target = otherPlayers[0];
        const doubleRent = bot.hand.find((c) => c.actionType === 'double_the_rent');
        const canDouble = Boolean(doubleRent && gameState.turnPlaysRemaining >= 2);

        const updated = playActionCard(gameState, botId, rentCard.id, {
          rentSetId: eligibleSet.id,
          rentColor: eligibleSet.color,
          targetPlayerId: target?.id,
          isDoubled: canDouble,
          doubleRentCardId: canDouble ? doubleRent?.id : undefined,
        });
        return { state: updated, deck, acted: true };
      }
    }

    // Strategy Priority 6: Sly Deal
    const slyDeal = bot.hand.find((c) => c.actionType === 'sly_deal');
    if (slyDeal) {
      for (const opp of gameState.players) {
        if (opp.id !== botId) {
          for (const s of opp.propertySets) {
            if (!s.isComplete && s.cards.length > 0) {
              const updated = playActionCard(gameState, botId, slyDeal.id, {
                targetPlayerId: opp.id,
                stolenSetId: s.id,
                stolenCardId: s.cards[0].id,
              });
              return { state: updated, deck, acted: true };
            }
          }
        }
      }
    }

    // Strategy Priority 7: Debt Collector or Birthday
    const debtCollector = bot.hand.find((c) => c.actionType === 'debt_collector');
    if (debtCollector) {
      const opp = gameState.players.find((p) => p.id !== botId);
      if (opp) {
        const updated = playActionCard(gameState, botId, debtCollector.id, {
          targetPlayerId: opp.id,
        });
        return { state: updated, deck, acted: true };
      }
    }

    const birthday = bot.hand.find((c) => c.actionType === 'its_my_birthday');
    if (birthday) {
      const updated = playActionCard(gameState, botId, birthday.id, {});
      return { state: updated, deck, acted: true };
    }

    // Strategy Priority 8: Bank money or action cards
    const moneyCard = bot.hand.find((c) => c.type === 'money');
    if (moneyCard) {
      const updated = playCardToBank(gameState, botId, moneyCard.id);
      return { state: updated, deck, acted: true };
    }

    const anyBankable = bot.hand.find(
      (c) => c.value > 0 && c.type !== 'property' && c.type !== 'wildcard'
    );
    if (anyBankable) {
      const updated = playCardToBank(gameState, botId, anyBankable.id);
      return { state: updated, deck, acted: true };
    }
  }

  // End of turn: If hand still has more than 7 cards, discard down to 7
  if (bot.hand.length > 7) {
    const sortedHand = [...bot.hand].sort((a, b) => a.value - b.value);
    const toDiscard = sortedHand[0];
    const updated = discardCard(gameState, botId, toDiscard.id);
    return { state: updated, deck, acted: true };
  }

  // Once hand <= 7: End turn
  const endRes = endTurn(gameState, deck, botId);
  return { state: endRes.state, deck: endRes.deck, acted: true };
}
