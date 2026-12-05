(() => {
  'use strict';


  const WHATSAPP_RESTAURANT = '2290142085510';

  
  const OUVERTURE = 11;
  const FERMETURE = 22;

  
  const formatPrix = (montant) =>
    new Intl.NumberFormat('fr-FR').format(montant).replace(/\s/g, ' ') + ' F CFA';


  const numeroValide = (numero) =>
    /^(\+?229)?\d{10}$/.test(numero.replace(/[\s.-]/g, ''));

  
  const dateLocaleISO = (date) => {
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, '0');
    const jour = String(date.getDate()).padStart(2, '0');
    return `${annee}-${mois}-${jour}`;
  };



  const initNavigation = () => {
    const bouton = document.querySelector('.menu-toggle');
    const nav = document.getElementById('main-nav');
    if (!bouton || !nav) return;

    bouton.addEventListener('click', () => {
      const ouvert = bouton.getAttribute('aria-expanded') === 'true';
      bouton.setAttribute('aria-expanded', String(!ouvert));
      nav.classList.toggle('is-open', !ouvert);
      bouton.querySelector('.sr-only').textContent = ouvert
        ? 'Ouvrir le menu'
        : 'Fermer le menu';
    });
  };

  

  const CHAMPS_OBLIGATOIRES = ['nom', 'prenom', 'numero', 'adresse', 'quantite', 'heure'];

  
  const verifierCommande = (d) => {
    if (!d.nom) return { champ: 'nom', message: 'Merci d\'indiquer votre nom.' };
    if (!d.prenom) return { champ: 'prenom', message: 'Merci d\'indiquer votre prénom.' };

    if (!numeroValide(d.numero)) {
      return {
        champ: 'numero',
        message: 'Numéro invalide : 10 chiffres attendus (l\'indicatif 229 est facultatif).'
      };
    }

    if (!d.adresse) {
      return {
        champ: 'adresse',
        message: 'Indiquez une adresse de livraison, ou « Retrait au restaurant ».'
      };
    }

    const quantite = Number(d.quantite);
    if (!Number.isInteger(quantite) || quantite < 1 || quantite > 50) {
      return { champ: 'quantite', message: 'La quantité doit être comprise entre 1 et 50.' };
    }

    if (!d.heure) return { champ: 'heure', message: 'Indiquez l\'heure souhaitée.' };

    return null;
  };

  
  const construireMessageCommande = (d) => {
    const retrait = /retrait/i.test(d.adresse);
    const lieu = retrait ? 'à récupérer au restaurant' : `livré à ${d.adresse}`;
    const heure = d.heure.replace(':', 'h');

    return [
      `Bonjour, j'aimerais commander « ${d.plat} » à ${formatPrix(Number(d.prix))}.`,
      '',
      `Je m'appelle ${d.nom} ${d.prenom}, joignable au ${d.numero}, et je voudrais ${d.quantite} portion(s) de ce plat ${lieu}.`,
      '',
      retrait
        ? `Je passerai le récupérer à ${heure}.`
        : `Je souhaiterais être livré(e) à ${heure}.`,
      '',
      'Merci !'
    ].join('\n');
  };

  const initCommande = () => {
    const dialog = document.getElementById('dialog-commande');
    const form = document.getElementById('form-commande');
    if (!dialog || !form) return;

    const erreurBox = form.querySelector('.form-error');

    const masquerErreur = () => {
      erreurBox.hidden = true;
      erreurBox.textContent = '';
      CHAMPS_OBLIGATOIRES.forEach((id) => form.elements[id].removeAttribute('aria-invalid'));
    };

    const afficherErreur = (message, champ) => {
      erreurBox.textContent = message;
      erreurBox.hidden = false;
      form.elements[champ].setAttribute('aria-invalid', 'true');
      form.elements[champ].focus();
    };

    
    document.querySelectorAll('.btn-commander').forEach((bouton) => {
      bouton.addEventListener('click', () => {
        form.reset();
        masquerErreur();

        
        form.elements.plat.value = bouton.dataset.plat;
        form.elements.prix.value = bouton.dataset.prix;
        document.getElementById('plat-nom').textContent = bouton.dataset.plat;
        document.getElementById('plat-prix').textContent = formatPrix(Number(bouton.dataset.prix));

        dialog.showModal();
        form.elements.nom.focus();
      });
    });

  
    dialog.querySelectorAll('[data-close-dialog]').forEach((bouton) => {
      bouton.addEventListener('click', () => dialog.close());
    });

    
    form.addEventListener('submit', (event) => {
      event.preventDefault(); 
      masquerErreur();

      const donnees = Object.fromEntries(new FormData(form));
      for (const cle in donnees) {
        donnees[cle] = String(donnees[cle]).trim();
      }

      const probleme = verifierCommande(donnees);
      if (probleme) {
        afficherErreur(probleme.message, probleme.champ);
        return;
      }

      const texte = encodeURIComponent(construireMessageCommande(donnees));
      window.open(`https://wa.me/${WHATSAPP_RESTAURANT}?text=${texte}`, '_blank', 'noopener');
      dialog.close();
    });
  };

  
  const verifierReservation = (d) => {
    if (!d.nom) return { champ: 'nom', message: 'Merci d\'indiquer votre nom.' };
    if (!d.prenom) return { champ: 'prenom', message: 'Merci d\'indiquer votre prénom.' };

    if (!numeroValide(d.numero)) {
      return {
        champ: 'numero',
        message: 'Numéro invalide : 10 chiffres attendus (l\'indicatif 229 est facultatif).'
      };
    }

    if (!d.date) return { champ: 'date', message: 'Indiquez la date souhaitée.' };

    const aujourdhui = new Date();
    const dateChoisie = new Date(`${d.date}T00:00`);
    const debutAujourdhui = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate());

    if (dateChoisie < debutAujourdhui) {
      return { champ: 'date', message: 'La date ne peut pas être dans le passé.' };
    }

    if (!d.heure) return { champ: 'heure', message: 'Indiquez l\'heure souhaitée.' };

    const [heures, minutes] = d.heure.split(':').map(Number);
    if (heures < OUVERTURE || heures >= FERMETURE) {
      return {
        champ: 'heure',
        message: `Nous sommes ouverts de ${OUVERTURE}h à ${FERMETURE}h. Choisissez un horaire dans ce créneau.`
      };
    }

    
    if (dateChoisie.getTime() === debutAujourdhui.getTime()) {
      const maintenant = aujourdhui.getHours() * 60 + aujourdhui.getMinutes();
      if (heures * 60 + minutes <= maintenant) {
        return { champ: 'heure', message: 'Cet horaire est déjà passé. Choisissez une heure ultérieure.' };
      }
    }

    const personnes = Number(d.personnes);
    if (!Number.isInteger(personnes) || personnes < 1 || personnes > 20) {
      return { champ: 'personnes', message: 'Le nombre de personnes doit être compris entre 1 et 20.' };
    }

    return null;
  };


  const construireMessageReservation = (d) => {
    const dateTexte = new Date(`${d.date}T00:00`).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
    const heure = d.heure.replace(':', 'h');

    const lignes = [
      'Bonjour, je souhaiterais réserver une table dans votre restaurant.',
      '',
      `Nom : ${d.nom}`,
      `Prénom : ${d.prenom}`,
      `Date : ${dateTexte}`,
      `Heure : ${heure}`,
      `Nombre de personnes : ${d.personnes}`,
      `Téléphone : ${d.numero}`
    ];

    if (d.message) {
      lignes.push(`Message complémentaire : ${d.message}`);
    }

    lignes.push('', 'Merci de me confirmer la disponibilité.');
    return lignes.join('\n');
  };

  const initReservation = () => {
    const form = document.getElementById('form-reservation');
    if (!form) return;

    const erreurBox = form.querySelector('.form-error');

    
    form.elements.date.min = dateLocaleISO(new Date());

    const masquerErreur = () => {
      erreurBox.hidden = true;
      erreurBox.textContent = '';
      Array.from(form.elements).forEach((champ) => champ.removeAttribute('aria-invalid'));
    };

    const afficherErreur = (message, champ) => {
      erreurBox.textContent = message;
      erreurBox.hidden = false;
      form.elements[champ].setAttribute('aria-invalid', 'true');
      form.elements[champ].focus();
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      masquerErreur();

      const donnees = Object.fromEntries(new FormData(form));
      for (const cle in donnees) {
        donnees[cle] = String(donnees[cle]).trim();
      }

      const probleme = verifierReservation(donnees);
      if (probleme) {
        afficherErreur(probleme.message, probleme.champ);
        return;
      }

      const texte = encodeURIComponent(construireMessageReservation(donnees));
      window.open(`https://wa.me/${WHATSAPP_RESTAURANT}?text=${texte}`, '_blank', 'noopener');
    });
  };

    /* ---------- Agrandissement des photos du menu ---------- */

  const initZoomImages = () => {
    const images = document.querySelectorAll('.plat img');
    if (!images.length) return;

    // Fenêtre créée une seule fois, réutilisée pour toutes les photos
    const zoom = document.createElement('dialog');
    zoom.className = 'dialog-zoom';
    zoom.innerHTML = `
      <button type="button" class="zoom-fermer" aria-label="Fermer la photo">×</button>
      <img src="" alt="">
    `;
    document.body.appendChild(zoom);

    const imageZoom = zoom.querySelector('img');
    zoom.querySelector('.zoom-fermer').addEventListener('click', () => zoom.close());

    // Clic en dehors de la photo : on ferme
    zoom.addEventListener('click', (event) => {
      if (event.target === zoom) zoom.close();
    });

    images.forEach((img) => {
      img.classList.add('zoomable');
      img.setAttribute('tabindex', '0'); // accessible au clavier
      img.setAttribute('role', 'button');

      const ouvrir = () => {
        imageZoom.src = img.src;
        imageZoom.alt = img.alt;
        zoom.showModal();
      };

      img.addEventListener('click', ouvrir);
      img.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          ouvrir();
        }
      });
    });
  };
  initNavigation();
  initCommande();
  initReservation();
  initZoomImages();
})();