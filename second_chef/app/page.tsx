import SecondChefProvider from '@/app/components/SecondChefProvider';
import PageView from '@/app/components/PageView';
import PageMotion from '@/app/components/PageMotion';
import { SiteHeader, MobileAppNav } from '@/app/components/navigation/Navigation';
import MagazineHome from '@/app/components/home/MagazineHome';
import { DiscoverView, FavoritesView } from '@/app/components/recipes/RecipeViews';
import RecipeModal from '@/app/components/recipes/RecipeModal';
import PantryView from '@/app/components/pantry/PantryView';
import ShoppingView from '@/app/components/shopping/ShoppingView';
import ProfileView from '@/app/components/profile/ProfileView';
import AccountView from '@/app/components/account/AccountView';
import PrivacyView from '@/app/components/legal/PrivacyView';

export default function Page() {
  return (
    <SecondChefProvider>
      <PageMotion />
      <SiteHeader />
      <main id="fo-tartalom" tabIndex={-1}>
        <PageView name="home">
          <MagazineHome />
        </PageView>
        <PageView name="discover"><DiscoverView /></PageView>
        <PageView name="pantry"><PantryView /></PageView>
        <PageView name="favorites"><FavoritesView /></PageView>
        <PageView name="shopping"><ShoppingView /></PageView>
        <PageView name="profile"><ProfileView /></PageView>
        <PageView name="account"><AccountView /></PageView>
        <PageView name="privacy"><PrivacyView /></PageView>
      </main>
      <MobileAppNav />
      <RecipeModal />
    </SecondChefProvider>
  );
}
