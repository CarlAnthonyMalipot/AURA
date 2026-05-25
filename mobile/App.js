import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Image, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  SafeAreaView, 
  Dimensions, 
  Animated, 
  PanResponder, 
  ActivityIndicator,
  Alert,
  StatusBar,
  RefreshControl,
  AppState
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';
import { 
  ArrowLeft, 
  Heart, 
  Search, 
  ShoppingBag, 
  User as UserIcon, 
  Plus, 
  Minus, 
  Trash2, 
  Camera as CameraIcon, 
  Check, 
  MapPin, 
  Phone, 
  LogOut, 
  Eye, 
  Info,
  ChevronRight,
  CreditCard,
  Smartphone,
  DollarSign,
  Lock
} from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

// ----------------------------------------------------
// THEME COLORS (Mirroring Desktop Web App)
// ----------------------------------------------------
const COLORS = {
  primary: '#1A3026',     // Deep luxury forest green
  secondary: '#FFFFFF',   // Pure White
  bg: '#F9F6F0',          // Ivory / Soft Cream
  accentGold: '#C2A482',  // Champagne Gold
  textPrimary: '#2C2825', // Dark charcoal coffee
  textSecondary: '#706861', // Warm slate gray
  textLight: '#BCAE9E',   // Soft warm gray
  border: '#EBE5DB',
  success: '#3E6B4E',
  error: '#B23B3B'
};

// ----------------------------------------------------
// PRESET BACKGROUNDS FOR AR PLACEMENT VIEW
// ----------------------------------------------------
const PRESET_BACKGROUNDS = [
  {
    id: 'living_room',
    name: 'Luxury Living',
    uri: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80&w=1000'
  },
  {
    id: 'bedroom',
    name: 'Forest Loft',
    uri: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&q=80&w=1000'
  },
  {
    id: 'dining_room',
    name: 'Champagne Dining',
    uri: 'https://images.unsplash.com/photo-1617806118233-18e1db207f62?auto=format&fit=crop&q=80&w=1000'
  },
  {
    id: 'nordic_sunroom',
    name: 'Nordic Sunroom',
    uri: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&q=80&w=1000'
  }
];

// ----------------------------------------------------
// ONBOARDING SLIDES
// ----------------------------------------------------
const ONBOARDING_SLIDES = [
  {
    title: "Create your sanctuary.",
    desc: "Join Aura Home for a curated furniture experience, bringing architecture and comfort into your space.",
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&q=80&w=600'
  },
  {
    title: "Timeless Craftsmanship.",
    desc: "Every item is designed to last generations, utilizing organic materials and natural textures.",
    image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&q=80&w=600'
  },
  {
    title: "Augmented Vision.",
    desc: "Overlay items directly in your physical room using our virtual placement technology before buying.",
    image: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&q=80&w=600'
  }
];

export default function App() {
  // Navigation & States
  const [screen, setScreen] = useState('splash'); // splash, onboarding, login, register, home, details, cart, ar, profile, edit_profile
  const [navHistory, setNavHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  // User States
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  // Data States
  const [furniture, setFurniture] = useState([]);
  const [filteredFurniture, setFilteredFurniture] = useState([]);
  const [categories, setCategories] = useState(['All', 'Chairs', 'Tables', 'Lighting', 'Sofas']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  
  // App Feature States
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  
  // Checkout Modal State
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [selectedCartItemIds, setSelectedCartItemIds] = useState([]);
  const [checkoutSource, setCheckoutSource] = useState('cart'); // 'cart' or 'buy_now'
  const [buyNowItem, setBuyNowItem] = useState(null);
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutMobile, setCheckoutMobile] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('card');

  // Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regMobile, setRegMobile] = useState('');
  
  // Edit Profile Form States
  const [editUsername, setEditUsername] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');

  // Onboarding Carousel State
  const [onboardingIndex, setOnboardingIndex] = useState(0);

  // Pull-to-refresh State
  const [refreshing, setRefreshing] = useState(false);

  // Animation values
  const logoFade = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(1)).current;

  // AR Placement Screen Drag States
  const pan = useRef(new Animated.ValueXY()).current;
  const scale = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const [sliderScale, setSliderScale] = useState(1);
  const [sliderRotation, setSliderRotation] = useState(0);

  // Camera permissions
  const [hasCameraPermission, setHasCameraPermission] = useState(null);

  // AR Placement Screen Background States
  const [backgroundType, setBackgroundType] = useState('preset'); // 'preset' or 'custom'
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [customBackground, setCustomBackground] = useState(null);
  const [savedBackgrounds, setSavedBackgrounds] = useState([]); // User-snapped or uploaded room URIs
  const [activeProductImage, setActiveProductImage] = useState(null);

  // ----------------------------------------------------
  // NAVIGATION STACK HELPERS
  // ----------------------------------------------------
  const navigate = (toScreen) => {
    Animated.timing(contentFade, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true
    }).start(() => {
      setNavHistory(prev => [...prev, screen]);
      setScreen(toScreen);
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      }).start();
    });
  };

  const goBack = () => {
    if (navHistory.length === 0) return;
    Animated.timing(contentFade, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true
    }).start(() => {
      const prev = navHistory[navHistory.length - 1];
      setNavHistory(prevHistory => prevHistory.slice(0, -1));
      setScreen(prev);
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      }).start();
    });
  };

  // ----------------------------------------------------
  // ----------------------------------------------------
  // REF TO PREVENT INFINITE EFFECT LOOP
  // ----------------------------------------------------
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // ----------------------------------------------------
  // EFFECT: INITIAL SPLASH, AUTH LOAD & APP STATE LISTENERS
  // ----------------------------------------------------
  useEffect(() => {
    // Fade in splash logo
    Animated.timing(logoFade, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: true
    }).start();

    // Load persisted custom room backgrounds
    AsyncStorage.getItem('aura_saved_backgrounds')
      .then(val => {
        if (val) {
          try {
            setSavedBackgrounds(JSON.parse(val));
          } catch (e) {
            console.error("Failed to parse saved backgrounds:", e);
          }
        }
      })
      .catch(e => console.error("AsyncStorage load error:", e));

    // Check session
    supabase.auth.getSession().then(async ({ data: { session: activeSession } }) => {
      if (activeSession) {
        setSession(activeSession);
        fetchUserProfile(activeSession.user.id, true);
      } else {
        try {
          const completed = await AsyncStorage.getItem('has_completed_onboarding');
          setTimeout(() => {
            if (completed === 'true') {
              navigate('login');
            } else {
              navigate('onboarding');
            }
          }, 2500);
        } catch (e) {
          setTimeout(() => {
            navigate('onboarding');
          }, 2500);
        }
      }
    });

    // Sub to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, activeSession) => {
      if (activeSession) {
        // Only trigger screen transition to 'home' if the user is transitioning
        // from a logged-out state (session is currently null) to a logged-in state.
        // This prevents the screen resetting back to 'home' when resuming from the background.
        const isLogInOrSignUp = !sessionRef.current && activeSession;
        setSession(activeSession);
        fetchUserProfile(activeSession.user.id, isLogInOrSignUp);
      } else {
        setSession(null);
        setProfile(null);
      }
    });

    // App state change handler (resuming/minimizing safety)
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'active') {
        // App resumed - refresh catalog in background silently
        fetchProducts();
      } else if (nextAppState === 'background') {
        // If app minimized while in camera AR mode, transition back to details screen
        // to avoid camera freezes and blocked touch events on resume
        setScreen(prev => {
          if (prev === 'ar') {
            return 'details';
          }
          return prev;
        });
      }
    };

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.unsubscribe();
      appStateSubscription.remove();
    };
  }, []);

  // Fetch product catalog from Supabase (only active/unhidden items!)
  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('furniture_items')
        .select('*')
        .eq('is_hidden', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFurniture(data || []);
      setFilteredFurniture(data || []);
      
      // Dynamically extract unique categories from products
      if (data) {
        const uniqueCats = ['All', ...new Set(data.map(item => item.category).filter(Boolean))];
        setCategories(uniqueCats);
      }
    } catch (err) {
      console.error("Error fetching products: ", err.message);
    }
  };

  // Fetch logged-in user profile details
  const fetchUserProfile = async (uid, shouldNavigate = false) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single();

      if (error) throw error;
      setProfile(data);
      
      // Sync form fields
      if (data) {
        setEditUsername(data.username || '');
        setEditFullName(data.full_name || '');
        setEditMobile(data.mobile_number || '');
        setEditAddress(data.address || '');
        setEditAvatarUrl(data.avatar_url || '');
        setCheckoutName(data.full_name || '');
        setCheckoutMobile(data.mobile_number || '');
        setCheckoutAddress(data.address || '');
      }

      // Fetch products and cart once user verified
      fetchProducts();
      fetchUserCart(uid);
      
      if (shouldNavigate) {
        navigate('home');
      }
    } catch (err) {
      console.error("Error fetching profile: ", err.message);
      // Even if profile fetch fails, let them browse home as basic guest or re-auth
      fetchProducts();
      if (shouldNavigate) {
        navigate('home');
      }
    }
  };

  const fetchUserCart = async (uid) => {
    try {
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          quantity,
          color,
          furniture:furniture_items(*)
        `)
        .eq('user_id', uid);

      if (error) throw error;
      
      const parsedCart = (data || []).map(item => ({
        id: item.id,
        quantity: item.quantity,
        color: item.color,
        product: item.furniture
      }));
      setCart(parsedCart);
    } catch (err) {
      console.error("Error loading cart: ", err.message);
    }
  };

  // ----------------------------------------------------
  // ONBOARDING & REFRESH HELPERS
  // ----------------------------------------------------
  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('has_completed_onboarding', 'true');
    } catch (err) {
      console.error("Error saving onboarding state: ", err.message);
    }
    navigate('login');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchProducts();
      if (session) {
        const uid = session.user.id;
        await fetchUserCart(uid);
        // Refresh profile data silently in the background
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .single();
        if (data) {
          setProfile(data);
          setEditUsername(data.username || '');
          setEditFullName(data.full_name || '');
          setEditMobile(data.mobile_number || '');
          setEditAddress(data.address || '');
          setCheckoutName(data.full_name || '');
          setCheckoutMobile(data.mobile_number || '');
          setCheckoutAddress(data.address || '');
        }
      }
    } catch (err) {
      console.error("Error refreshing mobile data: ", err.message);
    } finally {
      setRefreshing(false);
    }
  };

  // ----------------------------------------------------
  // DATA FILTERING
  // ----------------------------------------------------
  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
    filterProducts(cat, searchTerm);
  };

  const handleSearch = (text) => {
    setSearchTerm(text);
    filterProducts(selectedCategory, text);
  };

  const filterProducts = (category, search) => {
    let result = [...furniture];
    if (category !== 'All') {
      result = result.filter(item => item.category === category);
    }
    if (search.trim()) {
      result = result.filter(item => 
        item.name.toLowerCase().includes(search.toLowerCase()) || 
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
      );
    }
    setFilteredFurniture(result);
  };

  // ----------------------------------------------------
  // AUTHENTICATION LOGIC (MOBILE CLIENT)
  // ----------------------------------------------------
  const handleLogin = async () => {
    if (!loginEmail.trim() || !loginPassword.trim()) {
      Alert.alert("Error", "Please fill in all email and password fields.");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword.trim()
      });

      if (error) throw error;
      fetchUserProfile(data.user.id);
    } catch (err) {
      Alert.alert("Authentication Failed", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regEmail.trim() || !regPassword.trim() || !regFullName.trim() || !regUsername.trim()) {
      Alert.alert("Validation Error", "All fields with * are required.");
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      Alert.alert("Password Mismatch", "Passwords do not match.");
      return;
    }
    if (regPassword.length < 6) {
      Alert.alert("Weak Password", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      // Supabase signup inserts account
      // Triggers automatically create public.profiles. We pass metadata!
      const { data, error } = await supabase.auth.signUp({
        email: regEmail.trim(),
        password: regPassword.trim(),
        options: {
          data: {
            username: regUsername.trim().toLowerCase(),
            full_name: regFullName.trim(),
            address: regAddress.trim(),
            mobile_number: regMobile.trim()
          }
        }
      });

      if (error) throw error;
      Alert.alert("Success", "Account created successfully! Welcome to Aura Home.", [
        { text: "Continue", onPress: () => fetchUserProfile(data.user.id) }
      ]);
    } catch (err) {
      Alert.alert("Registration Failed", err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: async () => {
        await supabase.auth.signOut();
        setCart([]);
        setFavorites([]);
        setScreen('login');
      }}
    ]);
  };

  // ----------------------------------------------------
  // SHOPPING CART LOGIC
  // ----------------------------------------------------
  const addToCart = async (product, color, qtyToAdd = 1, showSuccessAlert = true) => {
    if (!session) {
      Alert.alert("Account Required", "Please sign in or register to purchase items.", [
        { text: "Sign In", onPress: () => navigate('login') },
        { text: "Cancel", style: "cancel" }
      ]);
      return;
    }

    const chosenColor = color || (product.colors && product.colors[0]) || '#1A1A1A';
    
    // Check if duplicate exists locally
    const existingIndex = cart.findIndex(i => i.product.id === product.id && i.color === chosenColor);

    try {
      if (existingIndex > -1) {
        // Increment quantity in DB
        const cartItem = cart[existingIndex];
        const newQty = cartItem.quantity + qtyToAdd;
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: newQty })
          .eq('id', cartItem.id);

        if (error) throw error;
        
        const updatedCart = [...cart];
        updatedCart[existingIndex].quantity = newQty;
        setCart(updatedCart);
      } else {
        // Insert new cart item
        const { data, error } = await supabase
          .from('cart_items')
          .insert([
            {
              user_id: session.user.id,
              furniture_id: product.id,
              quantity: qtyToAdd,
              color: chosenColor
            }
          ])
          .select()
          .single();

        if (error) throw error;

        setCart([...cart, { id: data.id, quantity: qtyToAdd, color: chosenColor, product }]);
        setSelectedCartItemIds(prev => [...prev, data.id]);
      }
    } catch (err) {
      Alert.alert("Cart Error", err.message);
    }
  };

  const updateQuantity = async (cartId, currentQty, delta) => {
    const newQty = currentQty + delta;
    if (newQty <= 0) {
      // Remove item
      try {
        const { error } = await supabase
          .from('cart_items')
          .delete()
          .eq('id', cartId);

        if (error) throw error;
        setCart(cart.filter(item => item.id !== cartId));
      } catch (err) {
        Alert.alert("Error", err.message);
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQty })
        .eq('id', cartId);

      if (error) throw error;

      setCart(cart.map(item => item.id === cartId ? { ...item, quantity: newQty } : item));
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  };

  const calculateTotal = () => {
    const checkedItems = cart.filter(item => selectedCartItemIds.includes(item.id));
    const subtotal = checkedItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const shipping = subtotal > 0 ? 45.00 : 0.00;
    const total = subtotal + shipping;
    return { subtotal, shipping, total, checkedItems };
  };

  const toggleCartItemSelection = (itemId) => {
    if (selectedCartItemIds.includes(itemId)) {
      setSelectedCartItemIds(selectedCartItemIds.filter(id => id !== itemId));
    } else {
      setSelectedCartItemIds([...selectedCartItemIds, itemId]);
    }
  };

  const deleteCartItem = async (cartId, productName) => {
    Alert.alert(
      "Remove Item",
      `Are you sure you want to remove ${productName} from your cart?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Remove", 
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('cart_items')
                .delete()
                .eq('id', cartId);

              if (error) throw error;
              setCart(cart.filter(item => item.id !== cartId));
              setSelectedCartItemIds(selectedCartItemIds.filter(id => id !== cartId));
            } catch (err) {
              Alert.alert("Error", err.message);
            }
          }
        }
      ]
    );
  };

  const executeOrderPlacement = async (items, totalAmount) => {
    if (!checkoutName.trim() || !checkoutMobile.trim() || !checkoutAddress.trim()) {
      Alert.alert("Incomplete Details", "Please fill in your name, contact number, and shipping address.");
      return;
    }

    setLoading(true);
    try {
      // 1. Update profiles table with the new shipping details
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: checkoutName.trim(),
          mobile_number: checkoutMobile.trim(),
          address: checkoutAddress.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', session.user.id);

      if (profileError) throw profileError;

      // Sync local profile state so other screens update too!
      setProfile(prev => ({
        ...prev,
        full_name: checkoutName.trim(),
        mobile_number: checkoutMobile.trim(),
        address: checkoutAddress.trim()
      }));

      // Sync edit form fields too
      setEditFullName(checkoutName.trim());
      setEditMobile(checkoutMobile.trim());
      setEditAddress(checkoutAddress.trim());

      // 2. Perform cart deletion if checked out from cart
      if (checkoutSource === 'cart') {
        const checkedIds = items.map(item => item.id);
        const { error: cartError } = await supabase
          .from('cart_items')
          .delete()
          .in('id', checkedIds);

        if (cartError) throw cartError;

        setCart(cart.filter(item => !checkedIds.includes(item.id)));
        setSelectedCartItemIds([]);
      }

      setLoading(false);
      setCheckoutSuccess(true);
    } catch (err) {
      Alert.alert("Checkout Error", err.message);
      setLoading(false);
    }
  };

  // ----------------------------------------------------
  // PROFILE UPDATE LOGIC (USER CLIENT)
  // ----------------------------------------------------
  const handleSaveProfile = async () => {
    if (!editFullName.trim() || !editUsername.trim()) {
      Alert.alert("Error", "Name and Username cannot be empty.");
      return;
    }
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          username: editUsername.trim().toLowerCase(),
          full_name: editFullName.trim(),
          mobile_number: editMobile.trim(),
          address: editAddress.trim(),
          avatar_url: editAvatarUrl.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', session.user.id);

      if (error) throw error;
      
      setProfile({
        ...profile,
        username: editUsername.trim().toLowerCase(),
        full_name: editFullName.trim(),
        mobile_number: editMobile.trim(),
        address: editAddress.trim(),
        avatar_url: editAvatarUrl.trim()
      });
      setCheckoutName(editFullName.trim());
      setCheckoutMobile(editMobile.trim());
      setCheckoutAddress(editAddress.trim());
      
      Alert.alert("Success", "Profile details synchronized successfully.");
      goBack();
    } catch (err) {
      Alert.alert("Error Syncing Profile", err.message);
    } finally {
      setLoading(false);
    }
  };

  // Toggle favorite bookmark state
  const toggleFavorite = (productId) => {
    if (favorites.includes(productId)) {
      setFavorites(favorites.filter(id => id !== productId));
    } else {
      setFavorites([...favorites, productId]);
    }
  };

  // ----------------------------------------------------
  // PAN RESPONDER SETUP FOR SIMULATED AR
  // ----------------------------------------------------
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {
        pan.extractOffset();
      }
    })
  ).current;

  const openAR = async (product) => {
    setSelectedProduct(product);
    
    // Request media library and camera permissions upfront to be nice
    const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    setHasCameraPermission(camStatus === 'granted' || libStatus === 'granted');
    
    // Reset placements
    pan.setValue({ x: 0, y: 0 });
    pan.setOffset({ x: 0, y: 0 });
    scale.setValue(1);
    rotation.setValue(0);
    setSliderScale(1);
    setSliderRotation(0);

    // Reset AR background and active image states
    setBackgroundType('preset');
    setSelectedPresetIndex(0);
    setCustomBackground(null);
    setActiveProductImage(null);

    navigate('ar');
  };

  // Adjust interactive slider modifiers in AR
  const updateARScale = (val) => {
    setSliderScale(val);
    scale.setValue(val);
  };

  const updateARRotation = (val) => {
    setSliderRotation(val);
    rotation.setValue(val);
  };

  // ----------------------------------------------------
  // AR GALLERY & SNAP & BG REMOVAL HANDLERS
  // ----------------------------------------------------
  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Aura needs gallery access to upload room photos.');
        return;
      }

      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUri = result.assets[0].uri;
        setSavedBackgrounds(prev => {
          const updated = [newUri, ...prev.filter(uri => uri !== newUri)];
          AsyncStorage.setItem('aura_saved_backgrounds', JSON.stringify(updated)).catch(e => console.error("AsyncStorage save error:", e));
          return updated;
        });
        setCustomBackground(newUri);
        setBackgroundType('custom');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to pick image: ' + err.message);
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Aura needs camera access to take room photos.');
        return;
      }

      let result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUri = result.assets[0].uri;
        setSavedBackgrounds(prev => {
          const updated = [newUri, ...prev.filter(uri => uri !== newUri)];
          AsyncStorage.setItem('aura_saved_backgrounds', JSON.stringify(updated)).catch(e => console.error("AsyncStorage save error:", e));
          return updated;
        });
        setCustomBackground(newUri);
        setBackgroundType('custom');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to take photo: ' + err.message);
    }
  };

  const handleClearBackground = async (imageUri) => {
    setLoading(true);
    try {
      // 1. Retrieve keys from environment variables
      const removeBgKey = process.env.EXPO_PUBLIC_REMOVE_BG_API_KEY;
      const hfToken = process.env.EXPO_PUBLIC_HF_TOKEN;

      let processedImageUri = null;

      if (removeBgKey) {
        // --- REMOVE.BG API FLOW (using high-performance native FormData upload) ---
        console.log("Using Remove.bg API with native FormData...");
        
        const formData = new FormData();
        
        // Clean and resolve the filename and extension
        const filename = imageUri.split('/').pop() || 'photo.jpg';
        const fileType = filename.split('.').pop() || 'jpeg';
        const mimeType = fileType === 'png' ? 'image/png' : fileType === 'webp' ? 'image/webp' : 'image/jpeg';
        
        formData.append('image_file', {
          uri: imageUri,
          name: filename,
          type: mimeType,
        });
        formData.append('size', 'auto');

        const response = await fetch('https://api.remove.bg/v1.0/removebg', {
          method: 'POST',
          headers: {
            'X-Api-Key': removeBgKey,
          },
          body: formData,
        });

        if (!response.ok) {
          let errorMsg = 'Remove.bg request failed.';
          try {
            const errData = await response.json();
            if (errData && errData.errors && errData.errors[0]) {
              errorMsg = errData.errors[0].title || errorMsg;
            }
          } catch (_) {}
          throw new Error(errorMsg);
        }

        const responseBlob = await response.blob();
        processedImageUri = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(responseBlob);
        });

      } else {
        // --- HUGGING FACE RMBG-1.4 FLOW (using robust XMLHttpRequest + ArrayBuffer) ---
        console.log("Using Hugging Face RMBG-1.4 API with ArrayBuffer...");
        
        // Load the local image file into an ArrayBuffer securely
        // This completely bypasses React Native's Blob-related request body network bugs!
        const arrayBuffer = await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.onload = function () {
            resolve(xhr.response);
          };
          xhr.onerror = function (e) {
            console.error("XHR failed for local URI:", e);
            reject(new Error("Failed to read local photo. Please check permissions."));
          };
          xhr.responseType = "arraybuffer";
          xhr.open("GET", imageUri, true);
          xhr.send(null);
        });

        const headers = {
          'Content-Type': 'application/octet-stream',
        };
        if (hfToken) {
          headers['Authorization'] = `Bearer ${hfToken}`;
        }

        const response = await fetch('https://api-inference.huggingface.co/models/briaai/RMBG-1.4', {
          method: 'POST',
          headers,
          body: arrayBuffer,
        });

        if (!response.ok) {
          let errorMsg = 'Hugging Face request failed.';
          try {
            const errData = await response.json();
            if (errData && errData.error) {
              errorMsg = errData.error;
            }
          } catch (_) {}
          throw new Error(errorMsg);
        }

        const responseBlob = await response.blob();
        processedImageUri = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(responseBlob);
        });
      }

      // 3. Set the active transparent product image and notify
      if (processedImageUri) {
        setActiveProductImage(processedImageUri);
        Alert.alert("Success", "AI Background removed for a perfect sticker experience!");
      }

    } catch (err) {
      console.error("AI Background Removal error: ", err.message);
      
      let alertTitle = "API Error";
      let alertMessage = err.message || "Failed to process photo background.";
      
      if (err.message.includes("loading")) {
        alertTitle = "Model Loading";
        alertMessage = "The AI background remover model is currently spinning up on Hugging Face. Please try again in 10-15 seconds!";
      } else if (err.message.includes("Local file") || err.message.includes("read local")) {
        alertTitle = "File Access Error";
        alertMessage = err.message;
      } else if (err.message.includes("unauthorized") || err.message.includes("401") || err.message.includes("403") || err.message.includes("Key") || err.message.includes("API key")) {
        alertTitle = "Authentication Required";
        alertMessage = "API Authentication failed. Please check your tokens in the mobile/.env file.";
      } else if (err.message.includes("limit") || err.message.includes("429") || err.message.includes("credits") || err.message.includes("payment") || err.message.includes("Payment")) {
        alertTitle = "Rate Limit Reached";
        alertMessage = "The API rate limit or monthly credit quota has been reached. Please check your API account usage.";
      }
      
      Alert.alert(
        alertTitle,
        alertMessage,
        [{ text: "OK" }]
      );
      
      // Fallback: set active image but flag it so we can apply styles, or just use the same image.
      setActiveProductImage(imageUri);
    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // SCREEN: SPLASH
  // ====================================================
  if (screen === 'splash') {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="light-content" />
        <Animated.View style={[styles.splashCard, { opacity: logoFade }]}>
          <Text style={styles.splashLogo}>AURA</Text>
          <Text style={styles.splashTagline}>HOME ATELIER</Text>
        </Animated.View>
        <ActivityIndicator size="small" color={COLORS.accentGold} style={{ marginTop: 40 }} />
      </View>
    );
  }

  // ====================================================
  // SCREEN: ONBOARDING
  // ====================================================
  if (screen === 'onboarding') {
    const slide = ONBOARDING_SLIDES[onboardingIndex];
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.onboardWrapper}>
          <Image source={{ uri: slide.image }} style={styles.onboardImage} />
          
          <View style={styles.onboardContent}>
            <Text style={styles.onboardTitle}>{slide.title}</Text>
            <Text style={styles.onboardDesc}>{slide.desc}</Text>
            
            <View style={styles.dotRow}>
              {ONBOARDING_SLIDES.map((_, i) => (
                <TouchableOpacity key={i} onPress={() => setOnboardingIndex(i)}>
                  <View style={[styles.dot, onboardingIndex === i && styles.dotActive]} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.buttonRow}>
              {onboardingIndex < ONBOARDING_SLIDES.length - 1 ? (
                <>
                  <TouchableOpacity onPress={completeOnboarding} style={[styles.btnOutline, { flex: 1 }]}>
                    <Text style={styles.btnOutlineText}>Skip</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setOnboardingIndex(onboardingIndex + 1)} style={[styles.btnSolid, { flex: 2, marginLeft: 12 }]}>
                    <Text style={styles.btnSolidText}>Next</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={completeOnboarding} style={[styles.btnSolid, { width: '100%' }]}>
                  <Text style={styles.btnSolidText}>Get Started</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: USER LOGIN
  // ====================================================
  if (screen === 'login') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.authScroll}>
          <Text style={styles.authTitle}>Welcome Back</Text>
          <Text style={styles.authSub}>Enter your credentials to continue your home journey.</Text>

          <View style={styles.formCard}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput 
                placeholder="email@example.com"
                value={loginEmail}
                onChangeText={setLoginEmail}
                style={styles.textInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Security Password</Text>
              <TextInput 
                placeholder="••••••••"
                value={loginPassword}
                onChangeText={setLoginPassword}
                style={styles.textInput}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity 
              onPress={handleLogin}
              style={[styles.btnSolid, { width: '100%', paddingVertical: 16 }]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.secondary} />
              ) : (
                <Text style={styles.btnSolidText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.authSwitchRow}>
            <Text style={{ color: COLORS.textSecondary }}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigate('register')}>
              <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: USER SIGN UP
  // ====================================================
  if (screen === 'register') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={[styles.authScroll, { paddingVertical: 40 }]}>
          <TouchableOpacity onPress={goBack} style={styles.backFab}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>
          
          <Text style={[styles.authTitle, { marginTop: 16 }]}>Create Account</Text>
          <Text style={styles.authSub}>Join Aura for a highly personalized furniture curate.</Text>

          <View style={styles.formCard}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput 
                placeholder="Julian Aris"
                value={regFullName}
                onChangeText={setRegFullName}
                style={styles.textInput}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Username *</Text>
              <TextInput 
                placeholder="curator001"
                value={regUsername}
                onChangeText={setRegUsername}
                style={styles.textInput}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput 
                placeholder="email@example.com"
                value={regEmail}
                onChangeText={setRegEmail}
                style={styles.textInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput 
                placeholder="+1 (555) 019-9231"
                value={regMobile}
                onChangeText={setRegMobile}
                style={styles.textInput}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Delivery Address</Text>
              <TextInput 
                placeholder="104 Ocean Drive, Miami FL"
                value={regAddress}
                onChangeText={setRegAddress}
                style={styles.textInput}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Secure Password *</Text>
              <TextInput 
                placeholder="••••••••"
                value={regPassword}
                onChangeText={setRegPassword}
                style={styles.textInput}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirm Password *</Text>
              <TextInput 
                placeholder="••••••••"
                value={regPasswordConfirm}
                onChangeText={setRegPasswordConfirm}
                style={styles.textInput}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity 
              onPress={handleRegister}
              style={[styles.btnSolid, { width: '100%', paddingVertical: 16, marginTop: 12 }]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.secondary} />
              ) : (
                <Text style={styles.btnSolidText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.authSwitchRow}>
            <Text style={{ color: COLORS.textSecondary }}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigate('login')}>
              <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: HOME / PRODUCT CATALOGUE
  // ====================================================
  if (screen === 'home') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Home Header */}
        <View style={styles.homeHeader}>
          <View>
            <Text style={styles.homeBrandLogo}>Aura</Text>
            <Text style={{ fontSize: 10, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 1.5 }}>
              {session ? `Welcome, ${profile?.full_name || 'Guest'}` : 'CURATED LIVING'}
            </Text>
          </View>
          
          <View style={styles.headerIcons}>
            <TouchableOpacity onPress={() => navigate('cart')} style={styles.iconBadgeBtn}>
              <ShoppingBag color={COLORS.primary} size={22} />
              {cart.length > 0 && (
                <View style={styles.badgeCount}>
                  <Text style={styles.badgeText}>{cart.reduce((s, i) => s + i.quantity, 0)}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigate(session ? 'profile' : 'login')} style={styles.avatarCircleBtn}>
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatarImgSmall} />
              ) : (
                <UserIcon color={COLORS.primary} size={18} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Product Catalog Scroll */}
        <ScrollView 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          
          {/* Elegant Search Bar */}
          <View style={styles.searchContainerRow}>
            <View style={styles.searchBarWrapper}>
              <Search color={COLORS.textLight} size={18} style={styles.searchBarIcon} />
              <TextInput 
                placeholder="Search modern furniture..."
                value={searchTerm}
                onChangeText={handleSearch}
                placeholderTextColor={COLORS.textLight}
                style={styles.searchBarInput}
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity 
                  onPress={() => handleSearch('')} 
                  style={styles.searchClearBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.searchClearText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            {searchTerm.length > 0 && (
              <TouchableOpacity 
                onPress={() => handleSearch('')} 
                style={styles.searchCancelBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.searchCancelText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Featured Hero Banner */}
          <TouchableOpacity 
            activeOpacity={0.9}
            onPress={() => {
              const naraItem = furniture.find(f => f.name.includes('Nara') || f.name.includes('Eames')) || furniture[0];
              if (naraItem) {
                setSelectedProduct(naraItem);
                setSelectedColor(naraItem.colors ? naraItem.colors[0] : '');
                setDetailQuantity(1);
                navigate('details');
              }
            }}
            style={styles.heroBanner}
          >
            <Image 
              source={{ uri: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=80&w=600' }} 
              style={styles.heroImage} 
            />
            <View style={styles.heroOverlay}>
              <Text style={styles.heroSub}>NEW ARRIVAL</Text>
              <Text style={styles.heroTitle}>The Nara Lounge</Text>
              <Text style={styles.heroDescription}>Handcrafted Japanese Oak chaise with luxury custom textures.</Text>
            </View>
          </TouchableOpacity>

          {/* Categories Horizontal Selector */}
          <View style={{ marginVertical: 16 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
              {categories.map((cat) => (
                <TouchableOpacity 
                  key={cat} 
                  onPress={() => handleCategorySelect(cat)}
                  style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryChipText, selectedCategory === cat && styles.categoryChipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Discover Catalog Items Grid */}
          <Text style={styles.sectionHeader}>Discover Items</Text>
          {filteredFurniture.length === 0 ? (
            <View style={styles.emptyStateWrapper}>
              <Info color={COLORS.textLight} size={32} />
              <Text style={{ marginTop: 8, color: COLORS.textSecondary }}>No available furniture found.</Text>
            </View>
          ) : (
            <View style={styles.productGrid}>
              {filteredFurniture.map((item) => (
                <TouchableOpacity 
                  key={item.id} 
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedProduct(item);
                    setSelectedColor(item.colors ? item.colors[0] : '');
                    setDetailQuantity(1);
                    navigate('details');
                  }}
                  style={styles.productCard}
                >
                  <Image source={{ uri: item.image_url }} style={styles.productCardImage} />
                  
                  {/* Floating Like Icon */}
                  <TouchableOpacity onPress={() => toggleFavorite(item.id)} style={styles.heartFab}>
                    <Heart 
                      color={favorites.includes(item.id) ? COLORS.error : COLORS.primary} 
                      fill={favorites.includes(item.id) ? COLORS.error : 'none'} 
                      size={15} 
                    />
                  </TouchableOpacity>

                  <View style={styles.productCardInfo}>
                    <Text style={styles.productCardName}>{item.name}</Text>
                    <Text style={styles.productCardPrice}>${item.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
                    
                    {/* Visual Color swatches representation */}
                    <View style={styles.cardColorsRow}>
                      {item.colors && item.colors.slice(0, 3).map((col) => (
                        <View key={col} style={[styles.cardColorDot, { backgroundColor: col }]} />
                      ))}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: PRODUCT FULL DETAILS
  // ====================================================
  if (screen === 'details' && selectedProduct) {
    const item = selectedProduct;
    return (
      <View style={[styles.container, { backgroundColor: COLORS.secondary }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Full Image Banner */}
        <View style={styles.detailsHeader}>
          <Image source={{ uri: item.image_url }} style={styles.detailsImage} />
          
          {/* Header Controls Overlay */}
          <SafeAreaView style={styles.detailsOverlayHeader}>
            <TouchableOpacity onPress={goBack} style={styles.backFabDetails}>
              <ArrowLeft color={COLORS.primary} size={20} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => toggleFavorite(item.id)} style={styles.backFabDetails}>
              <Heart 
                color={favorites.includes(item.id) ? COLORS.error : COLORS.primary} 
                fill={favorites.includes(item.id) ? COLORS.error : 'none'}
                size={20} 
              />
            </TouchableOpacity>
          </SafeAreaView>
        </View>

        {/* Product Details Panel */}
        <ScrollView style={styles.detailsPanel} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          <View style={styles.detailsContentWrapper}>
            <View style={styles.detailsMeta}>
              <Text style={styles.detailsCategory}>{item.category.toUpperCase()}</Text>
              <TouchableOpacity onPress={() => openAR(item)} style={styles.arPill}>
                <CameraIcon color={COLORS.primary} size={14} />
                <Text style={styles.arPillText}>AR VIEW</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.detailsTitleName}>{item.name}</Text>
            <Text style={styles.detailsPrice}>${item.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            
            <Text style={styles.detailsDescription}>{item.description || "Crafted organically using curated materials. High-density padding, natural oak frame, and premium textures configured for absolute comfort."}</Text>

            {/* Colors Selection Swatches */}
            {item.colors && item.colors.length > 0 && (
              <View style={{ marginTop: 20, marginBottom: 10 }}>
                <Text style={styles.swatchLabel}>FINISH & LEATHER</Text>
                <View style={styles.detailsColorsRow}>
                  {item.colors.map((col) => (
                    <TouchableOpacity 
                      key={col} 
                      onPress={() => setSelectedColor(col)}
                      style={[styles.colorSelectionCircle, selectedColor === col && styles.colorSelectionCircleActive]}
                    >
                      <View style={[styles.colorSelectionDot, { backgroundColor: col }]} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Interactive Quantity Selector */}
            <View style={{ marginVertical: 15 }}>
              <Text style={styles.swatchLabel}>QUANTITY</Text>
              <View style={styles.detailQtyRow}>
                <TouchableOpacity 
                  onPress={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                  style={styles.detailQtyBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.detailQtyBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.detailQtyText}>{detailQuantity}</Text>
                <TouchableOpacity 
                  onPress={() => setDetailQuantity(detailQuantity + 1)}
                  style={styles.detailQtyBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.detailQtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Material & Size Specifications Card Mockup */}
            <View style={styles.detailsSpecsGrid}>
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Dimensions</Text>
                <Text style={styles.specValue}>32.75" H x 32.75" W</Text>
              </View>
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Material</Text>
                <Text style={styles.specValue}>Molded Plywood</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Buying Buttons Sticky */}
        <View style={styles.detailsStickyBottom}>
          <TouchableOpacity onPress={() => addToCart(item, selectedColor, detailQuantity)} style={styles.btnOutlineDetails}>
            <Text style={styles.btnOutlineDetailsText}>Add to Cart</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={async () => {
              if (!session) {
                Alert.alert("Account Required", "Please sign in or register to purchase items.", [
                  { text: "Sign In", onPress: () => navigate('login') },
                  { text: "Cancel", style: "cancel" }
                ]);
                return;
              }
              const chosenColor = selectedColor || (item.colors && item.colors[0]) || '#1A1A1A';
              
              setBuyNowItem({
                id: 'buynow',
                quantity: detailQuantity,
                color: chosenColor,
                product: item
              });
              setCheckoutSource('buy_now');
              navigate('checkout');
            }} 
            style={styles.btnSolidDetails}
          >
            <Text style={styles.btnSolidDetailsText}>Buy Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ====================================================
  // SCREEN: SHOPPING CART
  // ====================================================
  if (screen === 'cart') {
    const { subtotal, shipping, total } = calculateTotal();
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Cart Header */}
        <View style={styles.innerHeader}>
          <TouchableOpacity onPress={goBack} style={styles.backIconBtn}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>
          <Text style={styles.innerHeaderTitle}>Shopping Cart</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Cart Listing */}
        {cart.length === 0 ? (
          <View style={styles.cartEmptyContainer}>
            <ShoppingBag color={COLORS.textLight} size={64} />
            <Text style={styles.cartEmptyText}>Your cart is empty.</Text>
            <TouchableOpacity onPress={() => navigate('home')} style={[styles.btnSolid, { paddingHorizontal: 32, marginTop: 24 }]}>
              <Text style={styles.btnSolidText}>Continue Shopping</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
              {cart.map((item) => (
                <View key={item.id} style={styles.cartItemCard}>
                  {/* Selectable Checkbox */}
                  <TouchableOpacity 
                    onPress={() => toggleCartItemSelection(item.id)}
                    style={styles.cartCheckbox}
                    activeOpacity={0.7}
                  >
                    {selectedCartItemIds.includes(item.id) ? (
                      <View style={styles.cartCheckboxChecked}>
                        <Text style={styles.cartCheckmark}>✓</Text>
                      </View>
                    ) : (
                      <View style={styles.cartCheckboxUnchecked} />
                    )}
                  </TouchableOpacity>

                  <Image source={{ uri: item.product.image_url }} style={styles.cartItemImg} />
                  
                  <View style={styles.cartItemDetails}>
                    <Text style={styles.cartItemName}>{item.product.name}</Text>
                    <Text style={styles.cartItemCategory}>{item.product.category}</Text>
                    
                    {/* Selected Finish representation */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 6 }}>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>Finish:</Text>
                      <View style={[styles.cardColorDot, { backgroundColor: item.color }]} />
                    </View>

                    <Text style={styles.cartItemPrice}>${item.product.price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
                  </View>

                  <View style={styles.qtyContainer}>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity, -1)} style={styles.qtyBtn}>
                      <Minus color={COLORS.primary} size={10} />
                    </TouchableOpacity>
                    <Text style={styles.qtyNumber}>{item.quantity}</Text>
                    <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity, 1)} style={styles.qtyBtn}>
                      <Plus color={COLORS.primary} size={10} />
                    </TouchableOpacity>
                  </View>

                  {/* Absolute Trash Delete Button */}
                  <TouchableOpacity 
                    onPress={() => deleteCartItem(item.id, item.product.name)} 
                    style={styles.cartItemDeleteBtn}
                    activeOpacity={0.7}
                  >
                    <Trash2 color={COLORS.error} size={16} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            {/* Subtotal summary panel */}
            <View style={styles.checkoutPanel}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Subtotal</Text>
                <Text style={styles.priceValue}>${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              </View>
              
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Shipping</Text>
                <Text style={styles.priceValue}>${shipping.toFixed(2)}</Text>
              </View>

              <View style={styles.divider} />

              <View style={[styles.priceRow, { marginVertical: 12 }]}>
                <Text style={[styles.priceLabel, { fontWeight: '700', fontSize: 18, color: COLORS.primary }]}>Total</Text>
                <Text style={[styles.priceValue, { fontWeight: '700', fontSize: 18, color: COLORS.primary }]}>${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              </View>

              <TouchableOpacity 
                onPress={() => {
                  const { checkedItems } = calculateTotal();
                  if (checkedItems.length === 0) {
                    Alert.alert("Empty Selection", "Please check at least one item to proceed to checkout.");
                    return;
                  }
                  setCheckoutSource('cart');
                  navigate('checkout');
                }} 
                style={[styles.btnSolid, { width: '100%', paddingVertical: 16 }]}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.secondary} />
                ) : (
                  <Text style={styles.btnSolidText}>Proceed to Checkout</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Receipt successful overlay */}
        {checkoutSuccess && (
          <View style={styles.checkoutOverlay}>
            <View style={styles.successModal}>
              <View style={styles.successBadge}>
                <Check color={COLORS.secondary} size={32} />
              </View>
              
              <Text style={styles.successTitle}>Purchase Successful</Text>
              <Text style={styles.successDescription}>Your order has been safely received. A curation specialist will contact you shortly regarding delivery arrangements.</Text>
              
              <TouchableOpacity 
                onPress={() => {
                  setCheckoutSuccess(false);
                  navigate('home');
                }} 
                style={[styles.btnSolid, { width: '100%', paddingVertical: 14 }]}
              >
                <Text style={styles.btnSolidText}>Back to Curation</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: ORDER CHECKOUT PAGE
  // ====================================================
  if (screen === 'checkout') {
    const items = checkoutSource === 'buy_now' && buyNowItem
      ? [buyNowItem]
      : cart.filter(item => selectedCartItemIds.includes(item.id));

    // Calculate subtotal, shipping, and total for checkout
    const subtotal = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const tax = subtotal * 0.08;
    const finalShipping = shippingMethod === 'express' ? 25.00 : 0.00;
    const finalTotal = subtotal + finalShipping + tax;

    const profileIncomplete = !checkoutName.trim() || !checkoutMobile.trim() || !checkoutAddress.trim();

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Checkout Header */}
        <View style={styles.innerHeader}>
          <TouchableOpacity onPress={() => navigate(checkoutSource === 'buy_now' ? 'details' : 'cart')} style={styles.backIconBtn}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>
          <Text style={[styles.innerHeaderTitle, { textTransform: 'uppercase', letterSpacing: 1 }]}>Checkout</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
          {/* Shipping Tabs */}
          <View style={styles.checkoutTabsRow}>
            <View style={[styles.checkoutTab, styles.checkoutTabActive]}>
              <Text style={styles.checkoutTabTitleActive}>Shipping</Text>
            </View>
            <View style={styles.checkoutTab}>
              <Text style={styles.checkoutTabTitle}>Payment</Text>
            </View>
            <View style={styles.checkoutTab}>
              <Text style={styles.checkoutTabTitle}>Review</Text>
            </View>
          </View>

          {/* Shipping Address Section */}
          <View style={{ marginTop: 8 }}>
            <Text style={styles.checkoutSectionHeader}>Shipping Address</Text>
            
            <Text style={styles.checkoutInputLabel}>Full Name</Text>
            <TextInput
              style={[styles.checkoutInput, !checkoutName.trim() && styles.checkoutInputError]}
              value={checkoutName}
              onChangeText={setCheckoutName}
              placeholder="e.g. Julianne Moore"
              placeholderTextColor={COLORS.textLight}
            />

            <Text style={styles.checkoutInputLabel}>Mobile Number</Text>
            <TextInput
              style={[styles.checkoutInput, !checkoutMobile.trim() && styles.checkoutInputError]}
              value={checkoutMobile}
              onChangeText={setCheckoutMobile}
              placeholder="e.g. +1 555-0199"
              placeholderTextColor={COLORS.textLight}
              keyboardType="phone-pad"
            />

            <Text style={styles.checkoutInputLabel}>Street Address</Text>
            <TextInput
              style={[styles.checkoutInput, !checkoutAddress.trim() && styles.checkoutInputError, { minHeight: 60, textAlignVertical: 'top' }]}
              value={checkoutAddress}
              onChangeText={setCheckoutAddress}
              placeholder="e.g. 742 Evergreen Terrace"
              placeholderTextColor={COLORS.textLight}
              multiline
            />

            {profileIncomplete && (
              <View style={styles.incompleteBanner}>
                <Text style={styles.incompleteBannerText}>⚠️ Enter name, phone, and address to place order.</Text>
              </View>
            )}
          </View>

          {/* Shipping Method Section */}
          <View style={{ marginTop: 12 }}>
            <Text style={styles.checkoutSectionHeader}>Shipping Method</Text>
            
            <TouchableOpacity 
              onPress={() => setShippingMethod('standard')}
              style={[styles.shippingCard, shippingMethod === 'standard' && styles.shippingCardSelected]}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={styles.radioOutline}>
                  {shippingMethod === 'standard' && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={styles.shippingMethodTitle}>Standard Delivery</Text>
                  <Text style={styles.shippingMethodSub}>3-5 Business Days</Text>
                </View>
              </View>
              <Text style={styles.shippingPriceText}>Free</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => setShippingMethod('express')}
              style={[styles.shippingCard, shippingMethod === 'express' && styles.shippingCardSelected]}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={styles.radioOutline}>
                  {shippingMethod === 'express' && <View style={styles.radioDot} />}
                </View>
                <View>
                  <Text style={styles.shippingMethodTitle}>Express Courier</Text>
                  <Text style={styles.shippingMethodSub}>Next Day Delivery</Text>
                </View>
              </View>
              <Text style={styles.shippingPriceText}>$25.00</Text>
            </TouchableOpacity>
          </View>

          {/* Payment Method Section */}
          <View style={{ marginTop: 12 }}>
            <Text style={styles.checkoutSectionHeader}>Payment Method</Text>
            
            <View style={styles.paymentMethodsRow}>
              <TouchableOpacity 
                onPress={() => setPaymentMethod('card')}
                style={[styles.paymentMethodTab, paymentMethod === 'card' && styles.paymentMethodTabSelected]}
                activeOpacity={0.8}
              >
                <CreditCard color={paymentMethod === 'card' ? '#FFF' : COLORS.primary} size={16} />
                <Text style={[styles.paymentMethodTabText, paymentMethod === 'card' && styles.paymentMethodTabTextSelected]}>Card</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setPaymentMethod('apple')}
                style={[styles.paymentMethodTab, paymentMethod === 'apple' && styles.paymentMethodTabSelected]}
                activeOpacity={0.8}
              >
                <Smartphone color={paymentMethod === 'apple' ? '#FFF' : COLORS.primary} size={16} />
                <Text style={[styles.paymentMethodTabText, paymentMethod === 'apple' && styles.paymentMethodTabTextSelected]}>Apple Pay</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => setPaymentMethod('paypal')}
                style={[styles.paymentMethodTab, paymentMethod === 'paypal' && styles.paymentMethodTabSelected]}
                activeOpacity={0.8}
              >
                <DollarSign color={paymentMethod === 'paypal' ? '#FFF' : COLORS.primary} size={16} />
                <Text style={[styles.paymentMethodTabText, paymentMethod === 'paypal' && styles.paymentMethodTabTextSelected]}>PayPal</Text>
              </TouchableOpacity>
            </View>

            {paymentMethod === 'card' && (
              <View style={styles.cardDetailsBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <CreditCard color={COLORS.primary} size={18} />
                  <View>
                    <Text style={styles.cardDetailsTitle}>Visa ending in 4421</Text>
                    <Text style={styles.cardDetailsSub}>Expires 12/26</Text>
                  </View>
                </View>
                <TouchableOpacity>
                  <Text style={styles.cardChangeLink}>Change</Text>
                </TouchableOpacity>
              </View>
            )}

            {paymentMethod === 'apple' && (
              <View style={styles.cardDetailsBox}>
                <Text style={{ fontSize: 13, color: COLORS.textSecondary, flex: 1 }}>Apple Pay selected. Verification via FaceID is required.</Text>
              </View>
            )}

            {paymentMethod === 'paypal' && (
              <View style={styles.cardDetailsBox}>
                <Text style={{ fontSize: 13, color: COLORS.textSecondary, flex: 1 }}>PayPal account selected (j******e@gmail.com).</Text>
              </View>
            )}
          </View>

          {/* Order Summary Section */}
          <View style={[styles.orderSummaryBox, { marginTop: 12 }]}>
            <Text style={[styles.checkoutSectionHeader, { marginBottom: 12 }]}>Order Summary</Text>
            
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Subtotal ({items.reduce((sum, i) => sum + i.quantity, 0)} items)</Text>
              <Text style={styles.priceValue}>${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Shipping</Text>
              <Text style={styles.priceValue}>{finalShipping > 0 ? `$${finalShipping.toFixed(2)}` : 'Free'}</Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Estimated Tax (8%)</Text>
              <Text style={styles.priceValue}>${tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>

            <View style={styles.divider} />

            <View style={[styles.priceRow, { marginVertical: 4 }]}>
              <Text style={[styles.priceLabel, { fontWeight: '700', fontSize: 16, color: COLORS.primary }]}>Total</Text>
              <Text style={[styles.priceValue, { fontWeight: '700', fontSize: 16, color: COLORS.primary }]}>${finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
          </View>

          {/* Complete Purchase Button */}
          <TouchableOpacity 
            onPress={() => executeOrderPlacement(items, finalTotal)} 
            style={[styles.completePurchaseBtn, profileIncomplete && { backgroundColor: COLORS.textLight, opacity: 0.6 }]}
            disabled={loading || profileIncomplete}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.secondary} />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.completePurchaseBtnText}>Complete Purchase</Text>
                <Lock color="#FFF" size={16} />
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>

        {/* Receipt successful overlay */}
        {checkoutSuccess && (
          <View style={styles.checkoutOverlay}>
            <View style={styles.successModal}>
              <View style={styles.successBadge}>
                <Check color={COLORS.secondary} size={32} />
              </View>
              <Text style={styles.successTitle}>Order Placed!</Text>
              <Text style={styles.successDescription}>
                Thank you for your purchase! Your order for bespoke furniture has been placed under secure Cash-on-Delivery payment.
              </Text>
              <TouchableOpacity 
                onPress={() => {
                  setCheckoutSuccess(false);
                  navigate('home');
                }} 
                style={[styles.btnSolid, { width: '100%', paddingVertical: 14, borderRadius: 30 }]}
              >
                <Text style={styles.btnSolidText}>Back to Catalog</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: SIMULATED AR PLACEMENT MODE
  // ====================================================
  if (screen === 'ar' && selectedProduct) {
    const item = selectedProduct;

    const activeBackgroundUri = backgroundType === 'preset' 
      ? PRESET_BACKGROUNDS[selectedPresetIndex].uri 
      : customBackground;

    return (
      <View style={styles.arContainer}>
        {/* Environment Background (Preset or custom room image) */}
        {activeBackgroundUri ? (
          <Image 
            source={{ uri: activeBackgroundUri }} 
            style={StyleSheet.absoluteFillObject} 
            resizeMode="cover"
          />
        ) : (
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#1A3026' }]} />
        )}

        {/* Head controls */}
        <SafeAreaView style={styles.arOverlayHeader}>
          <TouchableOpacity onPress={goBack} style={styles.backFabDetails}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>

          <View style={styles.arStatusPill}>
            <Text style={styles.arStatusText}>
              {backgroundType === 'preset' ? 'PRESET ENVIRONMENT' : 'CUSTOM ROOM'}
            </Text>
          </View>
          
          <View style={{ width: 40 }} />
        </SafeAreaView>

        {/* TOUCH AREA FOR DRAGGING FURNITURE STICKER */}
        <View style={styles.arTouchArea}>
          <Animated.View 
            {...panResponder.panHandlers}
            style={[
              styles.arStickerContainer,
              {
                backgroundColor: 'transparent',
                borderWidth: 0,
                padding: 0,
                shadowOpacity: 0.15, // Soft realistic furniture drop shadow
                shadowRadius: 8,
                elevation: 0,
              },
              {
                transform: [
                  { translateX: pan.x },
                  { translateY: pan.y },
                  { scale: scale },
                  { rotate: rotation.interpolate({
                      inputRange: [0, 360],
                      outputRange: ['0deg', '360deg']
                    })
                  }
                ]
              }
            ]}
          >
            <Image 
              source={{ uri: activeProductImage || item.image_url }} 
              style={styles.arFurnitureStickerImg} 
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* Interactive Sliders for Scale & Background Control */}
        <View style={styles.arControlPanel}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
            <Text style={styles.arControlTitle}>Room Placement Controls</Text>
            
            {/* Custom Background Actions (Gallery Upload and Snapping Photo) */}
            <View style={styles.arActionButtonsRow}>
              <TouchableOpacity onPress={takePhoto} style={styles.arActionBtn}>
                <CameraIcon color={COLORS.primary} size={14} />
                <Text style={styles.arActionBtnText}>Snap Room</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={pickImage} style={styles.arActionBtn}>
                <Plus color={COLORS.primary} size={14} />
                <Text style={styles.arActionBtnText}>Upload Room</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => handleClearBackground(item.image_url)} 
                style={[styles.arActionBtn, { backgroundColor: COLORS.accentGold, borderColor: COLORS.accentGold }]}
              >
                <Info color="#FFF" size={14} />
                <Text style={[styles.arActionBtnText, { color: '#FFF' }]}>AI Clear BG</Text>
              </TouchableOpacity>
            </View>

            {/* Custom Snapped Environments Slider */}
            {savedBackgrounds.length > 0 && (
              <>
                <Text style={styles.arSectionSub}>Your Custom Environments</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
                  {savedBackgrounds.map((bgUri, index) => (
                    <TouchableOpacity 
                      key={`custom-bg-${index}`}
                      onPress={() => {
                        setBackgroundType('custom');
                        setCustomBackground(bgUri);
                      }}
                      style={[
                        styles.presetThumbWrapper,
                        backgroundType === 'custom' && customBackground === bgUri && styles.presetThumbActive
                      ]}
                    >
                      <Image source={{ uri: bgUri }} style={styles.presetThumbImg} />
                      <Text style={styles.presetThumbText} numberOfLines={1}>{`Room #${savedBackgrounds.length - index}`}</Text>
                      
                      {/* Delete button */}
                      <TouchableOpacity 
                        onPress={(e) => {
                          e.stopPropagation();
                          Alert.alert(
                            "Delete Room",
                            "Remove this custom environment?",
                            [
                              { text: "Cancel", style: "cancel" },
                              { 
                                text: "Delete", 
                                style: "destructive", 
                                onPress: () => {
                                  setSavedBackgrounds(prev => {
                                    const updated = prev.filter(uri => uri !== bgUri);
                                    AsyncStorage.setItem('aura_saved_backgrounds', JSON.stringify(updated)).catch(err => console.error(err));
                                    if (customBackground === bgUri) {
                                      setBackgroundType('preset');
                                      setSelectedPresetIndex(0);
                                    }
                                    return updated;
                                  });
                                }
                              }
                            ]
                          );
                        }}
                        style={styles.deleteThumbBtn}
                      >
                        <Text style={styles.deleteThumbText}>×</Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Preset Rooms Slider */}
            <Text style={styles.arSectionSub}>Or Select Preset Environment</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
              {PRESET_BACKGROUNDS.map((preset, index) => (
                <TouchableOpacity 
                  key={preset.id}
                  onPress={() => {
                    setBackgroundType('preset');
                    setSelectedPresetIndex(index);
                  }}
                  style={[
                    styles.presetThumbWrapper,
                    backgroundType === 'preset' && selectedPresetIndex === index && styles.presetThumbActive
                  ]}
                >
                  <Image source={{ uri: preset.uri }} style={styles.presetThumbImg} />
                  <Text style={styles.presetThumbText} numberOfLines={1}>{preset.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Placement controls */}
            <View style={styles.sliderGroup}>
              <Text style={styles.sliderLabel}>Sticker Size Scale ({Math.round(sliderScale * 100)}%)</Text>
              <View style={styles.sliderSimRow}>
                <TouchableOpacity onPress={() => updateARScale(Math.max(0.4, sliderScale - 0.1))} style={styles.arQtyBtn}>
                  <Minus color={COLORS.primary} size={14} />
                </TouchableOpacity>
                <View style={styles.sliderTrackSim}>
                  <View style={[styles.sliderFillSim, { width: `${(sliderScale - 0.4) / 1.6 * 100}%` }]} />
                </View>
                <TouchableOpacity onPress={() => updateARScale(Math.min(2.0, sliderScale + 0.1))} style={styles.arQtyBtn}>
                  <Plus color={COLORS.primary} size={14} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.sliderGroup}>
              <Text style={styles.sliderLabel}>Rotation ({sliderRotation}°)</Text>
              <View style={styles.sliderSimRow}>
                <TouchableOpacity onPress={() => updateARRotation((sliderRotation - 15 + 360) % 360)} style={styles.arQtyBtn}>
                  <Minus color={COLORS.primary} size={14} />
                </TouchableOpacity>
                <View style={styles.sliderTrackSim}>
                  <View style={[styles.sliderFillSim, { width: `${sliderRotation / 360 * 100}%` }]} />
                </View>
                <TouchableOpacity onPress={() => updateARRotation((sliderRotation + 15) % 360)} style={styles.arQtyBtn}>
                  <Plus color={COLORS.primary} size={14} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity 
              onPress={() => {
                Alert.alert("Success", "Furniture placed in environment snapshot!");
                goBack();
              }} 
              style={[styles.btnSolid, { paddingVertical: 12, marginTop: 12 }]}
            >
              <Text style={styles.btnSolidText}>Lock Placement</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    );
  }

  // ====================================================
  // SCREEN: USER PROFILE
  // ====================================================
  if (screen === 'profile') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Inner Header */}
        <View style={styles.innerHeader}>
          <TouchableOpacity onPress={goBack} style={styles.backIconBtn}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>
          <Text style={styles.innerHeaderTitle}>Aura Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Profile Card */}
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
          <View style={styles.profileBigCard}>
            <Image 
              source={{ uri: profile?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300' }} 
              style={styles.profileBigAvatar} 
            />
            <Text style={styles.profileBigName}>{profile?.full_name || 'Guest User'}</Text>
            <Text style={styles.profileBigUsername}>@{profile?.username || 'username'}</Text>
            
            <TouchableOpacity 
              onPress={() => navigate('edit_profile')}
              style={[styles.btnOutline, { paddingVertical: 8, paddingHorizontal: 24, marginTop: 16 }]}
            >
              <Text style={styles.btnOutlineText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Details list */}
          <Text style={styles.profileSectionLabel}>DELIVERY INFORMATION</Text>
          
          <View style={styles.profileDetailsList}>
            <View style={styles.profileDetailsRow}>
              <MapPin color={COLORS.accentGold} size={18} />
              <View style={styles.profileDetailsInfo}>
                <Text style={styles.profileDetailsHeader}>Shipping Address</Text>
                <Text style={styles.profileDetailsValue}>{profile?.address || 'No address specified.'}</Text>
              </View>
            </View>

            <View style={styles.profileDetailsRow}>
              <Phone color={COLORS.accentGold} size={18} />
              <View style={styles.profileDetailsInfo}>
                <Text style={styles.profileDetailsHeader}>Mobile Number</Text>
                <Text style={styles.profileDetailsValue}>{profile?.mobile_number || 'No contact details specified.'}</Text>
              </View>
            </View>
          </View>

          {/* Action Logouts */}
          <TouchableOpacity 
            onPress={handleLogout} 
            style={[styles.btnOutline, { borderColor: COLORS.error, marginTop: 40 }]}
          >
            <LogOut color={COLORS.error} size={18} style={{ marginRight: 8 }} />
            <Text style={{ color: COLORS.error, fontWeight: '600' }}>Sign Out Account</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====================================================
  // SCREEN: EDIT PROFILE
  // ====================================================
  if (screen === 'edit_profile') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.bg }]}>
        <StatusBar barStyle="dark-content" />
        
        {/* Inner Header */}
        <View style={styles.innerHeader}>
          <TouchableOpacity onPress={goBack} style={styles.backIconBtn}>
            <ArrowLeft color={COLORS.primary} size={20} />
          </TouchableOpacity>
          <Text style={styles.innerHeaderTitle}>Edit Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}>
          <View style={styles.formCard}>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Avatar Image URL</Text>
              <TextInput 
                placeholder="https://example.com/avatar.jpg"
                value={editAvatarUrl}
                onChangeText={setEditAvatarUrl}
                style={styles.textInput}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>User Name</Text>
              <TextInput 
                placeholder="Julian Aris"
                value={editFullName}
                onChangeText={setEditFullName}
                style={styles.textInput}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput 
                placeholder="username"
                value={editUsername}
                onChangeText={setEditUsername}
                style={styles.textInput}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Mobile Phone</Text>
              <TextInput 
                placeholder="+1 (555) 019-9231"
                value={editMobile}
                onChangeText={setEditMobile}
                style={styles.textInput}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Shipping Destination</Text>
              <TextInput 
                placeholder="104 Ocean Drive, Miami FL"
                value={editAddress}
                onChangeText={setEditAddress}
                style={styles.textInput}
              />
            </View>

            <TouchableOpacity 
              onPress={handleSaveProfile}
              style={[styles.btnSolid, { width: '100%', paddingVertical: 14, marginTop: 12 }]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.secondary} />
              ) : (
                <Text style={styles.btnSolidText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}

// ----------------------------------------------------
// LAYOUT STYLESHEET
// ----------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  splashContainer: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  splashCard: {
    alignItems: 'center'
  },
  splashLogo: {
    fontSize: 54,
    fontFamily: 'serif',
    color: COLORS.bg,
    letterSpacing: 8,
    fontWeight: '300'
  },
  splashTagline: {
    fontSize: 10,
    color: COLORS.accentGold,
    letterSpacing: 4,
    marginTop: 8
  },
  onboardWrapper: {
    flex: 1
  },
  onboardImage: {
    width: width,
    height: height * 0.5,
    resizeMode: 'cover'
  },
  onboardContent: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    padding: 32,
    justifyContent: 'space-between'
  },
  onboardTitle: {
    fontSize: 32,
    fontFamily: 'serif',
    color: COLORS.primary,
    fontWeight: '700',
    lineHeight: 38
  },
  onboardDesc: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 24,
    marginTop: 16
  },
  dotRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginVertical: 12
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    marginHorizontal: 4
  },
  dotActive: {
    backgroundColor: COLORS.primary,
    width: 18
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 20
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row'
  },
  btnOutlineText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: 15
  },
  btnSolid: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  btnSolidText: {
    color: COLORS.secondary,
    fontWeight: '600',
    fontSize: 15
  },
  authScroll: {
    paddingHorizontal: 28,
    paddingTop: 64,
    paddingBottom: 40
  },
  authTitle: {
    fontSize: 36,
    fontFamily: 'serif',
    color: COLORS.primary,
    fontWeight: '700'
  },
  authSub: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 8,
    marginBottom: 36,
    lineHeight: 22
  },
  formCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#2C2825',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2
  },
  inputGroup: {
    marginBottom: 20
  },
  inputLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 8
  },
  textInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 12,
    fontSize: 15,
    color: COLORS.textPrimary
  },
  authSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24
  },
  backFab: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border
  },
  homeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.secondary
  },
  homeBrandLogo: {
    fontSize: 24,
    fontFamily: 'serif',
    color: COLORS.primary,
    letterSpacing: 2,
    fontWeight: '300'
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconBadgeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg
  },
  badgeCount: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.accentGold,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3
  },
  badgeText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '700'
  },
  avatarCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border
  },
  avatarImgSmall: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  searchContainerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    gap: 10
  },
  searchBarWrapper: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    paddingHorizontal: 16
  },
  searchBarIcon: {
    marginRight: 10
  },
  searchBarInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary
  },
  searchClearBtn: {
    padding: 6,
    marginLeft: 6,
    justifyContent: 'center',
    alignItems: 'center'
  },
  searchClearText: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: 'bold'
  },
  searchCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4
  },
  searchCancelText: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '600'
  },
  heroBanner: {
    marginHorizontal: 20,
    marginTop: 16,
    height: 200,
    borderRadius: 12,
    overflow: 'hidden'
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 48, 38, 0.45)',
    justifyContent: 'flex-end',
    padding: 20
  },
  heroSub: {
    color: COLORS.accentGold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2
  },
  heroTitle: {
    color: COLORS.secondary,
    fontFamily: 'serif',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4
  },
  heroDescription: {
    color: COLORS.border,
    fontSize: 12,
    marginTop: 4,
    opacity: 0.9
  },
  categoryChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary
  },
  categoryChipText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 13
  },
  categoryChipTextActive: {
    color: COLORS.secondary
  },
  sectionHeader: {
    fontSize: 20,
    fontFamily: 'serif',
    color: COLORS.primary,
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    fontWeight: '600'
  },
  emptyStateWrapper: {
    alignItems: 'center',
    paddingVertical: 40
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between'
  },
  productCard: {
    width: '48%',
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden'
  },
  productCardImage: {
    width: '100%',
    height: 140,
    resizeMode: 'cover'
  },
  heartFab: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  productCardInfo: {
    padding: 12
  },
  productCardName: {
    fontWeight: '600',
    fontSize: 14,
    color: COLORS.textPrimary
  },
  productCardPrice: {
    fontFamily: 'serif',
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 4
  },
  cardColorsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 8
  },
  cardColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 0.5,
    borderColor: COLORS.border
  },
  detailsHeader: {
    height: height * 0.45,
    position: 'relative'
  },
  detailsImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  detailsOverlayHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: StatusBar.currentHeight || 12
  },
  backFabDetails: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border
  },
  detailsPanel: {
    flex: 1,
    backgroundColor: COLORS.secondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24
  },
  detailsContentWrapper: {
    padding: 24
  },
  detailsMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  detailsCategory: {
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
    color: COLORS.accentGold
  },
  arPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  arPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary
  },
  detailsTitleName: {
    fontSize: 28,
    fontFamily: 'serif',
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 8
  },
  detailsPrice: {
    fontSize: 20,
    fontFamily: 'serif',
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 4
  },
  detailsDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginTop: 16
  },
  swatchLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 10
  },
  detailsColorsRow: {
    flexDirection: 'row',
    gap: 12
  },
  colorSelectionCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  colorSelectionCircleActive: {
    borderColor: COLORS.primary,
    borderWidth: 2
  },
  colorSelectionDot: {
    width: 22,
    height: 22,
    borderRadius: 11
  },
  detailsSpecsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12
  },
  specBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 16
  },
  specLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textTransform: 'uppercase'
  },
  specValue: {
    fontWeight: '600',
    fontSize: 13,
    color: COLORS.textPrimary,
    marginTop: 4
  },
  detailsStickyBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    gap: 12
  },
  btnOutlineDetails: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14
  },
  btnOutlineDetailsText: {
    color: COLORS.primary,
    fontWeight: '600'
  },
  btnSolidDetails: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14
  },
  btnSolidDetailsText: {
    color: COLORS.secondary,
    fontWeight: '600'
  },
  innerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.secondary
  },
  backIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  innerHeaderTitle: {
    fontSize: 18,
    fontFamily: 'serif',
    fontWeight: '600',
    color: COLORS.primary
  },
  cartEmptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40
  },
  cartEmptyText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    marginTop: 16,
    fontWeight: '500'
  },
  cartItemCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center'
  },
  cartItemImg: {
    width: 80,
    height: 80,
    borderRadius: 8,
    resizeMode: 'cover'
  },
  cartItemDetails: {
    flex: 1,
    marginLeft: 16
  },
  cartItemName: {
    fontWeight: '600',
    fontSize: 15,
    color: COLORS.textPrimary
  },
  cartItemCategory: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2
  },
  cartItemPrice: {
    fontFamily: 'serif',
    fontWeight: '600',
    fontSize: 15,
    color: COLORS.primary,
    marginTop: 4
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 4,
    paddingVertical: 2,
    backgroundColor: COLORS.bg,
    width: 80,
    height: 32,
    marginRight: 8
  },
  qtyBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  qtyNumber: {
    fontWeight: '600',
    fontSize: 13,
    color: COLORS.textPrimary,
    minWidth: 16,
    textAlign: 'center'
  },
  checkoutPanel: {
    backgroundColor: COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 24
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4
  },
  priceLabel: {
    color: COLORS.textSecondary,
    fontSize: 14
  },
  priceValue: {
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontSize: 14
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12
  },
  checkoutOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 48, 38, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20
  },
  successModal: {
    width: '100%',
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border
  },
  successBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20
  },
  successTitle: {
    fontSize: 24,
    fontFamily: 'serif',
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 12
  },
  successDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24
  },
  arContainer: {
    flex: 1,
    backgroundColor: '#000'
  },
  arOverlayHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: StatusBar.currentHeight || 12,
    zIndex: 10
  },
  arStatusPill: {
    backgroundColor: COLORS.success,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4
  },
  arStatusText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1
  },
  arTouchArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  arFurnitureOverlayImg: {
    width: 250,
    height: 250,
    resizeMode: 'contain'
  },
  arStickerContainer: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#C2A482', // Gold luxury border
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  arFurnitureStickerImg: {
    width: 170,
    height: 170,
  },
  stickerBadge: {
    position: 'absolute',
    bottom: -8,
    backgroundColor: '#1A3026', // primary forest green
    borderColor: '#C2A482',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stickerBadgeText: {
    color: '#C2A482',
    fontSize: 7,
    fontWeight: '700',
    letterSpacing: 1,
  },
  arActionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  arActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(26, 48, 38, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(26, 48, 38, 0.1)',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  arActionBtnText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  arSectionSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  presetScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  presetThumbWrapper: {
    width: 90,
    marginRight: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(26, 48, 38, 0.03)',
    borderRadius: 12,
    padding: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  presetThumbActive: {
    borderColor: COLORS.accentGold,
    backgroundColor: 'rgba(194, 164, 130, 0.1)',
  },
  deleteThumbBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.95)',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.4,
    elevation: 2,
  },
  deleteThumbText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    lineHeight: 14,
    textAlign: 'center',
  },
  presetThumbImg: {
    width: 78,
    height: 52,
    borderRadius: 8,
    marginBottom: 4,
  },
  presetThumbText: {
    fontSize: 9,
    color: COLORS.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    width: 78,
  },
  arControlPanel: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    maxHeight: 330, // Safe maxHeight so it fits beautifully!
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6
  },
  arControlTitle: {
    fontSize: 14,
    fontFamily: 'serif',
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16
  },
  sliderGroup: {
    marginBottom: 16
  },
  sliderLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 8
  },
  sliderSimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  arQtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: COLORS.border
  },
  sliderTrackSim: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    position: 'relative'
  },
  sliderFillSim: {
    position: 'absolute',
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3
  },
  profileBigCard: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#2C2825',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1
  },
  profileBigAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: COLORS.accentGold,
    marginBottom: 16
  },
  profileBigName: {
    fontSize: 22,
    fontFamily: 'serif',
    fontWeight: '700',
    color: COLORS.primary
  },
  profileBigUsername: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2
  },
  profileSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: COLORS.textSecondary,
    marginTop: 32,
    marginBottom: 12
  },
  profileDetailsList: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 20,
    gap: 20
  },
  profileDetailsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16
  },
  profileDetailsInfo: {
    flex: 1
  },
  profileDetailsHeader: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: COLORS.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5
  },
  profileDetailsValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
    marginTop: 4
  },
  // ----------------------------------------------------
  // DYLANTOT CUSTOM STYLES
  // ----------------------------------------------------
  detailQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 16
  },
  detailQtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.secondary
  },
  detailQtyBtnText: {
    fontSize: 18,
    color: COLORS.primary,
    fontWeight: '600'
  },
  detailQtyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    minWidth: 24,
    textAlign: 'center'
  },
  cartCheckbox: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cartCheckboxChecked: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cartCheckboxUnchecked: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.textLight,
    backgroundColor: 'transparent'
  },
  cartCheckmark: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold'
  },
  cartItemDeleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 6
  },
  checkoutTabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 8,
    marginBottom: 20
  },
  checkoutTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8
  },
  checkoutTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary
  },
  checkoutTabTitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500'
  },
  checkoutTabTitleActive: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700'
  },
  checkoutSectionHeader: {
    fontSize: 15,
    fontFamily: 'serif',
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 16
  },
  checkoutInputLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5
  },
  checkoutInput: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 16
  },
  checkoutInputError: {
    borderColor: '#EF4444'
  },
  incompleteBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16
  },
  incompleteBannerText: {
    color: '#D32F2F',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center'
  },
  shippingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12
  },
  shippingCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(26, 48, 38, 0.02)'
  },
  radioOutline: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary
  },
  shippingMethodTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary
  },
  shippingMethodSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2
  },
  shippingPriceText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary
  },
  paymentMethodsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16
  },
  paymentMethodTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12
  },
  paymentMethodTabSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary
  },
  paymentMethodTabText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '600'
  },
  paymentMethodTabTextSelected: {
    color: '#FFF'
  },
  cardDetailsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20
  },
  cardDetailsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary
  },
  cardDetailsSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2
  },
  cardChangeLink: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700'
  },
  orderSummaryBox: {
    backgroundColor: 'rgba(26, 48, 38, 0.03)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  completePurchaseBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4
  },
  completePurchaseBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700'
  }
});
