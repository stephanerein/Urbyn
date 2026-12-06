import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { InformationsComplementaires } from '../../components/InformationsComplementaires';
import { CarteChoix } from '../../components/ombrage/CarteChoix';
import {
  CHEMIN_DESCRIPTION,
  ecrireSelectionFacade,
  estPanneau,
  facadesCompletes,
  lireFacades,
  lireSelectionFacade,
  selectionFaite,
} from '../../lib/facade';

// Informations complémentaires du parcours façade, après la description. C'est ici que le
// client coche l'option M1 de sa toile imprimée, s'il y en a une (pas pour des panneaux).

export function FacadeInformationsPage() {
  const [selection, setSelection] = useState(lireSelectionFacade);
  if (!selectionFaite(selection) || selection.typeFacade === null) return <Navigate to="/habillage-urbain/facades/services" replace />;
  const description = CHEMIN_DESCRIPTION[selection.typeFacade];
  if (!facadesCompletes(lireFacades())) return <Navigate to={description} replace />;

  return (
    <InformationsComplementaires
      titreSEO="Habillage de façade — Informations complémentaires"
      graphisme={selection.graphisme}
      demandeEnseigne={selection.demandeEnseigne}
      retour={{ chemin: description, libelle: 'Retour à la description' }}
      suivant="/habillage-urbain/facades/coordonnees"
      optionsAvant={
        estPanneau(selection) ? undefined : (
          <CarteChoix
            coche={selection.m1}
            onChange={(m1) => {
              const suivante = { ...selection, toile: 'pleine' as const, m1 };
              setSelection(suivante);
              ecrireSelectionFacade(suivante);
            }}
            titre="Option M1 de la toile imprimée"
          >
            <p className="text-sm text-gray-600 mt-1">Toile classée M1 : classement de réaction au feu.</p>
          </CarteChoix>
        )
      }
    />
  );
}
