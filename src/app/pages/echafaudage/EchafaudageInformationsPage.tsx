import { Navigate } from 'react-router-dom';
import { InformationsComplementaires } from '../../components/InformationsComplementaires';
import { useDevisEchafaudage } from '../../lib/useDevisEchafaudage';

// Informations complémentaires du parcours échafaudage, après les options.

export function EchafaudageInformationsPage() {
  const { retour, selection, options } = useDevisEchafaudage();

  if (retour) return <Navigate to={retour} replace />;
  if (selection.pose === null) return <Navigate to="/habillage-urbain/echafaudages/chiffrage" replace />;

  return (
    <InformationsComplementaires
      titreSEO="Habillage d'échafaudage — Informations complémentaires"
      graphisme={options.graphisme}
      demandeEnseigne={selection.demandeEnseigne}
      retour={{ chemin: '/habillage-urbain/echafaudages/options', libelle: 'Retour aux options' }}
      suivant="/habillage-urbain/echafaudages/coordonnees"
    />
  );
}
