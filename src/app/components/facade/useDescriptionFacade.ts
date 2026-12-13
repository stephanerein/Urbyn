import { useState } from 'react';
import { ecrireFacades, lireFacades, nouvelleFacade, type Facade, type TypeFacade } from '../../lib/facade';

/**
 * État de la façade décrite pour un type d'habillage. Une façade enregistrée d'un autre type
 * (le client a changé d'habillage aux services) est reprise à zéro, sans ses portes ni son départ.
 */
export function useDescriptionFacade(type: TypeFacade) {
  const [facade, setFacade] = useState<Facade>(() => {
    const enregistree = lireFacades()[0];
    if (!enregistree) return nouvelleFacade(type);
    return enregistree.type === type ? enregistree : { ...enregistree, type, bas: 0, portes: [] };
  });

  const modifier = (changement: Partial<Facade>) => {
    const suivante = { ...facade, ...changement };
    setFacade(suivante);
    ecrireFacades([suivante]);
  };
  return { facade, modifier };
}
