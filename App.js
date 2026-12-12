import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator, Alert, Animated, Image, Modal, Platform, Pressable, ScrollView,
  Share, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import {Ionicons} from '@expo/vector-icons';
import {blank, styles as s, C} from './theme';
import {menu, branches, categories, events, sizes, espressoSizes, coinValue, referralBonus, money, coins, distance, placeOrder, milkExtra, decafExtra, earnedCoins, eventPrice, reservationFor, reserveEvent} from './cafe';

const photos = {
  cup: require('./assets/cup.png'),
  takeaway: require('./assets/takeaway.png'),
  iced: require('./assets/iced.png'),
  espresso: require('./assets/espresso.png'),
  openMilk: require('./assets/open-milk.png'),
  openBlack: require('./assets/open-black.png'),
  openIced: require('./assets/open-iced.png'),
  openCocoa: require('./assets/open-cocoa.png'),
};
const eventPhoto = require('./assets/events.jpg');
const storageKey = 'rocaff:accounts:v1';
const stories = [
  {label:'Klasikler', image:'cup', color:'#c19579', item:menu[0]},
  {label:'Buz Gibi', image:'iced', color:'#729282', item:menu[4]},
  {label:'Çekirdek', image:'espresso', color:'#a47760', item:menu[2]},
  {label:'Etkinlikler', image:'event', color:'#bf8a91'},
];

function Icon({name, size=22, color=C.brown}) {
  return <Ionicons name={name} size={size} color={color}/>;
}

function Logo({small=false,onPress}) {
  const mark = <Image accessibilityLabel="ROCAFF" source={require('./assets/rocaff-logo.png')}
    style={small ? s.logoSmall : s.logo} resizeMode="contain"/>;
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel="ROCAFF ana sayfa" hitSlop={6} onPress={onPress}>{mark}</Pressable>
    : mark;
}

function takeAwayImage(item) {
  if (item.id === 'chocolate') return 'openCocoa';
  return {cup:'openMilk',espresso:'openBlack',iced:'openIced'}[item.image];
}

function Button({title, onPress, icon, secondary=false, disabled=false, style}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({pressed}) => [s.button, secondary && s.buttonSecondary, (disabled || pressed) && s.dim, style]}>
    {icon && <Icon name={icon} color={secondary ? C.green : '#fff'} size={19}/>}
    <Text style={[s.buttonText, secondary && s.green]}>{title}</Text>
  </Pressable>;
}

function IconButton({name,label,onPress}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.iconButton}>
    <Icon name={name}/>
  </Pressable>;
}

function Drink({name, style}) {
  return <Image source={photos[name]} resizeMode="contain" style={style}/>;
}

function Beans({value, onChange, light=false}) {
  return <View style={s.beans} accessibilityLabel={onChange ? 'Kahve puanı seç' : `${value}/5 kahve çekirdeği`}>
    {Array.from({length:5}, (_, index) => {
      const bean = <View style={[s.bean, {backgroundColor:index < Math.round(value) ? (light ? '#ebc398' : C.green) : (light ? '#796859' : '#e1e5e0')}]}>
        <View style={s.beanLine}/>
      </View>;
      return onChange
        ? <Pressable accessibilityRole="button" accessibilityLabel={`${index+1} çekirdek`} key={index} onPress={() => onChange(index+1)} style={s.beanTap}>{bean}</Pressable>
        : <View key={index}>{bean}</View>;
    })}
  </View>;
}

function ratingFor(reviews, id) {
  const entries = reviews.filter(review => review.product === id);
  return entries.length ? entries.reduce((sum, review) => sum + review.rating, 0) / entries.length : 0;
}

function Intro({onAuth}) {
  return <SafeAreaView style={s.safe}>
    <ScrollView contentContainerStyle={s.intro} bounces={false}>
      <Logo/>
      <View style={s.introArt}>
        <View style={s.introArch}/>
        <Text style={s.introArchText}>ROCAFF</Text>
        <Drink name="takeaway" style={s.introDrink}/>
      </View>
      <Text style={s.introTitle}>Kahve zamanı.</Text>
      <Text style={s.introDesc}>Kahveni seç, şubenden al, Ro-Coin biriktir.</Text>
      <Button title="Kayıt ol" onPress={() => onAuth('register')} icon="arrow-forward"/>
      <Button title="Giriş yap" onPress={() => onAuth('login')} secondary/>
    </ScrollView>
  </SafeAreaView>;
}

function Auth({mode, onClose, onSubmit}) {
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [invite,setInvite] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const register = mode === 'register';

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      setError(await onSubmit({name:name.trim(),email:email.trim().toLowerCase(),password,invite:invite.trim().toUpperCase()}));
    } catch {
      setError('İşlem tamamlanamadı. Tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  return <SafeAreaView style={s.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <IconButton name="arrow-back" label="Geri" onPress={onClose}/>
      <Logo/>
      <Text style={s.title}>{register ? 'ROCAFF’a katıl' : 'Tekrar merhaba'}</Text>
      {register && <Field label="Adın" value={name} onChangeText={setName} autoComplete="name" maxLength={40}/>}
      <Field label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/>
      <Field label="Şifre" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={register ? 'new-password' : 'current-password'}/>
      {register && <Field label="Davet kodu (isteğe bağlı)" value={invite} onChangeText={setInvite} autoCapitalize="characters"/>}
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
      <Button title={busy ? 'Bir dakika…' : register ? 'Kayıt ol' : 'Giriş yap'} onPress={submit} disabled={busy}/>
    </ScrollView>
  </SafeAreaView>;
}

function Field({label, ...props}) {
  return <View style={s.field}>
    <Text style={s.fieldLabel}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={C.muted} style={s.input} {...props}/>
  </View>;
}

function CoffeeCard({item, progress, spacing, index, width, rating, onOpen}) {
  const [flipped,setFlipped] = useState(false);
  const rotation = useRef(new Animated.Value(0)).current;
  const position = [(index-1)*spacing,index*spacing,(index+1)*spacing];
  const motion = values => progress.interpolate({inputRange:position,outputRange:values,extrapolate:'clamp'});
  const palette = [C.brown, '#315c49', '#604232', '#355c50'];

  function flip() {
    Animated.spring(rotation,{
      toValue:flipped ? 0 : 1, stiffness:150, damping:19, mass:0.75,
      useNativeDriver:Platform.OS !== 'web',
    }).start();
    setFlipped(!flipped);
  }

  function face(back) {
    return {
      opacity:rotation.interpolate({inputRange:[0,0.49,0.51,1],outputRange:back ? [0,0,1,1] : [1,1,0,0],extrapolate:'clamp'}),
      transform:[{perspective:850},{rotateY:rotation.interpolate({
        inputRange:[0,1],outputRange:back ? ['-180deg','0deg'] : ['0deg','180deg'],
      })}],
    };
  }

  return <Animated.View style={[s.heroWrap,{width,transform:[{scale:motion([0.87,1,0.87])},{translateY:motion([16,0,16])}]}]}>
    <View style={[s.hero,{backgroundColor:palette[index%palette.length]}]}>
      <View style={s.heroArch}/>
      <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} kartını çevir, ${flipped ? 'fincanı' : 'kapaksız paket bardağı'} göster`}
        onPress={flip} style={s.heroPhotos}>
        <Animated.View pointerEvents="none" style={[s.heroArtwork,{transform:[{translateX:motion([31,0,-31])},{scale:motion([0.76,1,0.76])}]}]}>
          <Animated.View style={[s.heroFace,face(false)]}><Drink name={item.image} style={s.heroCup}/></Animated.View>
          <Animated.View style={[s.heroFace,face(true)]}><Drink name={takeAwayImage(item)} style={s.heroToGo}/></Animated.View>
        </Animated.View>
        <View style={s.flipBadge}>
          <Icon name="swap-horizontal" color="#fff" size={16}/>
          <Text style={s.white}>{flipped ? 'Paket' : 'Fincan'}</Text>
        </View>
      </Pressable>
      <View style={s.heroBottom}>
        <View style={s.grow}>
          <Text style={s.heroName}>{item.name}</Text>
          <Text numberOfLines={2} style={s.heroDescription}>{item.desc}</Text>
          {rating ? <Beans value={rating} light/> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${money(item.price)}, detay`}
          onPress={() => onOpen(item,flipped ? 'Paket' : 'Fincanda')} style={s.heroOrder}>
          <Text style={s.heroPrice}>{money(item.price)}</Text><Icon name="arrow-forward" size={17} color={C.brown}/>
        </Pressable>
      </View>
    </View>
  </Animated.View>;
}

function Home({branch, products, reviews, openProduct, openBranches, openStory, seen, goEvents}) {
  const [category,setCategory] = useState('Tümü');
  const [query,setQuery] = useState('');
  const [slide,setSlide] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const {width} = useWindowDimensions();
  const contentWidth = Math.min(width, 620);
  const cardWidth = Math.max(230, Math.min(contentWidth - 70, 470));
  const spacing = cardWidth + 12;
  const search = query.trim().toLocaleLowerCase('tr-TR');
  const filtered = products.filter(item => (category === 'Tümü' || item.category === category)
    && item.name.toLocaleLowerCase('tr-TR').includes(search));

  function resetSlide() {
    setSlide(0);
    progress.setValue(0);
  }

  return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.home}>
    <View style={s.storyRow}>
      {stories.map((story,index) => <Pressable key={story.label} accessibilityRole="button" accessibilityLabel={`${story.label} hikâyesi`} onPress={() => openStory(index)} style={s.storyTile}>
        <View style={[s.storyRing, seen.includes(index) && s.storySeen]}>
          <View style={[s.storyCircle,{backgroundColor:story.color}]}>
            {story.image === 'event' ? <Image source={eventPhoto} style={s.storyThumb}/> : <Drink name={story.image} style={s.storyThumb}/>}
          </View>
        </View>
        <Text style={s.storyLabel}>{story.label}</Text>
      </Pressable>)}
    </View>
    <Pressable onPress={openBranches} accessibilityRole="button" style={s.branchPill}>
      <Icon name="location-outline" size={19} color={C.green}/>
      <Text style={s.branchPillText}>ROCAFF {branch.name}</Text>
      <Text style={s.branchRating}>★ {branch.rating.toFixed(1)}</Text>
      <Icon name="chevron-down" size={15} color={C.green}/>
    </Pressable>
    <View style={s.homeHeading}>
      <Text style={s.title}>Bugün ne içelim?</Text>
      <View style={s.search}>
        <Icon name="search-outline" color={C.green} size={20}/>
        <TextInput accessibilityLabel="Kahve ara" value={query} onChangeText={value => {resetSlide();setQuery(value);}} placeholder="Kahve ara" placeholderTextColor={C.muted} style={s.searchInput}/>
        {query ? <Pressable accessibilityLabel="Aramayı temizle" onPress={() => {resetSlide();setQuery('');}}><Icon name="close-circle-outline" size={20}/></Pressable> : null}
      </View>
    </View>
    <View style={s.chipRow}>
      {categories.map(label => <Pressable key={label} accessibilityRole="button" accessibilityState={{selected:category === label}} onPress={() => {resetSlide();setCategory(label);}} style={[s.chip,category === label && s.chipActive]}>
        <Text style={[s.chipText,category === label && s.white]}>{label}</Text>
      </Pressable>)}
    </View>
    {filtered.length ? <>
      <Animated.FlatList horizontal key={`${category}|${query}|${spacing}`} data={filtered} keyExtractor={item => item.id}
        contentContainerStyle={{paddingHorizontal:(contentWidth-cardWidth)/2}}
        ItemSeparatorComponent={() => <View style={{width:12}}/>}
        showsHorizontalScrollIndicator={false} snapToInterval={spacing} decelerationRate="fast" disableIntervalMomentum
        scrollEventThrottle={16} onScroll={Animated.event([{nativeEvent:{contentOffset:{x:progress}}}], {
          useNativeDriver:Platform.OS !== 'web', listener:event => setSlide(Math.max(0,Math.min(filtered.length-1,Math.round(event.nativeEvent.contentOffset.x/spacing)))),
        })}
        renderItem={({item,index}) => <CoffeeCard item={item} index={index} progress={progress}
          spacing={spacing} width={cardWidth} rating={ratingFor(reviews,item.id)} onOpen={openProduct}/>}/>
      <View style={s.dots}>{filtered.map((item,index) => <View key={item.id} style={[s.dot, index === slide && s.dotActive]}/>)}</View>
    </> : <Text style={[s.muted,s.empty]}>Aramana uygun kahve bulunamadı.</Text>}
    <Pressable accessibilityRole="button" onPress={goEvents} style={s.eventTeaser}>
      <Image source={eventPhoto} style={s.teaserImage}/>
      <View style={s.grow}><Text style={s.teaserTitle}>ROCAFF’ta buluşalım</Text><Text style={s.muted}>Quiz ve kitap buluşmaları</Text></View>
      <Icon name="arrow-forward" size={19}/>
    </Pressable>
  </ScrollView>;
}

function Product({item,initialServe,reviews,onBack,onAdd,onReview}) {
  const [size,setSize] = useState(0);
  const [quantity,setQuantity] = useState(1);
  const [serve,setServe] = useState(initialServe);
  const [lactoseFree,setLactoseFree] = useState(false);
  const [decaf,setDecaf] = useState(false);
  const [rating,setRating] = useState(0);
  const [comment,setComment] = useState('');
  const options = item.id === 'espresso' ? espressoSizes : sizes;
  const hasMilk = ['cappuccino','latte','iced','mocha','chocolate'].includes(item.id);
  const hasDecaf = item.id !== 'chocolate';
  const price = item.price + options[size].extra + (lactoseFree ? milkExtra : 0) + (decaf ? decafExtra : 0);
  const entries = reviews.filter(review => review.product === item.id);
  const average = ratingFor(reviews,item.id);

  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
    <View style={s.headingRow}><IconButton name="arrow-back" label="Menüye dön" onPress={onBack}/><Text style={s.section}>Kahve detayları</Text><View style={s.iconSpacer}/></View>
    <View style={s.detailArt}><View style={s.detailCircle}/><Drink name={serve === 'Paket' ? takeAwayImage(item) : item.image} style={s.detailDrink}/></View>
    <View style={s.headingRow}><Text style={s.title}>{item.name}</Text><Text style={s.price}>{money(price)}</Text></View>
    <Text style={s.muted}>{item.desc}</Text>
    <Text style={s.section}>Boyut</Text>
    <View style={s.choiceRow}>{options.map((option,index) => <Pressable key={option.label} accessibilityRole="button" accessibilityState={{selected:size === index}} onPress={() => setSize(index)} style={[s.sizeChoice,size === index && s.sizeActive]}>
      <Icon name="cafe-outline" color={size === index ? '#fff' : C.green} size={24}/>
      <Text style={[s.chipText,size === index && s.white]}>{option.label}</Text><Text style={[s.muted,size === index && s.white]}>{option.ml} ml</Text>
    </Pressable>)}</View>
    <Text style={s.section}>Servis</Text>
    <View style={s.choiceRow}>{['Fincanda','Paket'].map(label => <Pressable key={label} accessibilityRole="button" accessibilityState={{selected:serve === label}} onPress={() => setServe(label)} style={[s.chip,serve === label && s.chipActive]}><Text style={[s.chipText,serve === label && s.white]}>{label}</Text></Pressable>)}</View>
    {(hasMilk || hasDecaf) && <>
      <Text style={s.section}>Ek seçenekler</Text>
      <View style={s.choiceRow}>
        {hasMilk && <Extra label="Laktozsuz süt" price={milkExtra} selected={lactoseFree} onPress={() => setLactoseFree(!lactoseFree)}/>}
        {hasDecaf && <Extra label="Kafeinsiz" price={decafExtra} selected={decaf} onPress={() => setDecaf(!decaf)}/>}
      </View>
    </>}
    <Text style={s.branchRating}>Bu seçimle +{coins(earnedCoins(price*quantity))} Ro-Coin</Text>
    <View style={s.headingRow}>
      <View style={s.stepper}><IconButton name="remove" label="Adedi azalt" onPress={() => setQuantity(value => Math.max(1,value-1))}/><Text style={s.section}>{quantity}</Text><IconButton name="add" label="Adedi artır" onPress={() => setQuantity(value => Math.min(20,value+1))}/></View>
      <Button style={s.grow} title={`Ekle · ${money(price*quantity)}`} onPress={() => onAdd({product:item.id,name:item.name,price,quantity,serve,lactoseFree,decaf,size:options[size].label,canRedeem:item.id !== 'chocolate'})}/>
    </View>
    <View style={s.divider}/>
    <View style={s.headingRow}><Text style={s.section}>Yorumlar</Text>{average ? <View style={s.stepper}><Beans value={average}/><Text style={s.muted}>{average.toFixed(1)} ({entries.length})</Text></View> : null}</View>
    {entries.map(entry => <View key={entry.id} style={s.panel}><View style={s.headingRow}><Text style={s.strong}>{entry.author}</Text><Beans value={entry.rating}/></View><Text style={s.body}>{entry.text}</Text></View>)}
    <Beans value={rating} onChange={setRating}/>
    <Field label="Yorumun" value={comment} onChangeText={setComment} placeholder="Kahveni nasıl buldun?" multiline maxLength={500}/>
    <Button secondary title="Yorumu yayınla" disabled={!rating || !comment.trim()} onPress={() => {onReview(item.id,rating,comment.trim());setRating(0);setComment('');}}/>
  </ScrollView>;
}

function Extra({label,price,selected,onPress}) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{checked:selected}} onPress={onPress}
    style={[s.chip,selected && s.chipActive]}>
    <Text style={[s.chipText,selected && s.white]}>{selected ? '✓ ' : ''}{label} · +{money(price)}</Text>
  </Pressable>;
}

function StoryModal({index, onSelect, onClose, onOpen}) {
  const {width,height} = useWindowDimensions();
  const frameHeight = Math.min(height*0.72, 720, (width-24)*19/6);
  const frameWidth = frameHeight*6/19;
  const carousel = useRef(null);
  const initialOffset = useRef({x:index*width,y:0}).current;
  const dragIndex = useRef(index);
  const animation = useRef(new Animated.Value(index*width)).current;

  function turn(next) {
    if (next >= stories.length) return onClose();
    const page = Math.max(0,next);
    dragIndex.current = page;
    onSelect(page);
    carousel.current?.scrollTo({x:page*width,animated:true});
  }

  return <Modal visible animationType="fade" onRequestClose={onClose}>
    <SafeAreaView style={s.storyModal}>
      <View style={s.storyHeader}>
        <View style={s.storyBars}>{stories.map((item,i) => <View key={item.label} style={[s.storyBar,i <= index && s.storyBarActive]}/>)}</View>
        <IconButton name="close" label="Hikâyeyi kapat" onPress={onClose}/>
      </View>
      <Animated.ScrollView ref={carousel} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        contentOffset={initialOffset}
        onScroll={Animated.event([{nativeEvent:{contentOffset:{x:animation}}}],{useNativeDriver:Platform.OS !== 'web',listener:event => {
          const page = Math.max(0,Math.min(stories.length-1,Math.round(event.nativeEvent.contentOffset.x/width)));
          if (page !== dragIndex.current) {dragIndex.current=page;onSelect(page);}
        }})} scrollEventThrottle={16}>
        {stories.map((story,i) => {
          const scale = animation.interpolate({inputRange:[(i-1)*width,i*width,(i+1)*width],outputRange:[0.7,1,0.7],extrapolate:'clamp'});
          return <View key={story.label} style={[s.storyPage,{width}]}>
            <View style={[s.storyFrame,{width:frameWidth,height:frameHeight,backgroundColor:story.color}]}>
              <Text style={s.storyKicker}>{story.label}</Text>
              <Text style={s.storyTitle}>{story.item?.name ?? 'ROCAFF’ta buluşalım'}</Text>
              <Animated.View style={[s.storyArt,{transform:[{scale}]}]}>
                <View style={s.storyArch}/>
                {story.item ? <Drink name={story.image} style={s.storyDrink}/> : <Image source={eventPhoto} style={s.storyEvent}/>}
              </Animated.View>
              <Text style={s.storyCopy}>{story.item?.desc ?? 'Quiz geceleri ve kitap buluşmaları'}</Text>
              <Button title={story.item ? 'Kahveyi incele' : 'Etkinlikleri gör'} onPress={() => onOpen(story.item)} style={s.storyCTA}/>
            </View>
          </View>;
        })}
      </Animated.ScrollView>
      <View style={s.storyFooter}><IconButton name="chevron-back" label="Önceki hikâye" onPress={() => turn(index-1)}/><IconButton name="chevron-forward" label="Sonraki hikâye" onPress={() => turn(index+1)}/></View>
    </SafeAreaView>
  </Modal>;
}

function BranchModal({selected, coords, locationState, onClose, onLocate, onSelect}) {
  const options = coords ? [...branches].sort((a,b) => distance(coords,a)-distance(coords,b)) : branches;
  return <Modal visible animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.page}>
        <View style={s.headingRow}><Text style={s.title}>Şube seç</Text><IconButton name="close" label="Şube seçimini kapat" onPress={onClose}/></View>
        <Button title={locationState === 'loading' ? 'Konum aranıyor…' : 'Konumumla en yakın şubeyi bul'} secondary icon="locate-outline" onPress={onLocate} disabled={locationState === 'loading'}/>
        {locationState === 'unavailable' && <Text style={s.muted}>Konuma erişilemiyor. Şubeni aşağıdan seçebilirsin.</Text>}
        {options.map((branch,index) => <Pressable key={branch.id} accessibilityRole="button" accessibilityState={{selected:selected.id === branch.id}} onPress={() => onSelect(branch.id)} style={[s.panel,s.headingRow]}>
          <View style={s.grow}><Text style={s.strong}>ROCAFF {branch.name}</Text><Text style={s.muted}>{branch.district}</Text>
            {coords && <Text style={s.branchRating}>{index === 0 ? 'En yakın · ' : ''}{distance(coords,branch).toFixed(1)} km</Text>}
          </View>
          <Text style={s.branchRating}>★ {branch.rating.toFixed(1)}</Text>
          <Icon name={selected.id === branch.id ? 'checkmark-circle' : 'ellipse-outline'} color={C.green} size={20}/>
        </Pressable>)}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

function Cart({account, cart, branch, onRemove, onPlace, onBranch, goHome}) {
  const [free,setFree] = useState(false);
  const subtotal = cart.reduce((sum,item) => sum+item.price*item.quantity,0);
  const eligible = cart.filter(item => item.canRedeem);
  const canUse = (account.free > 0 || account.coins >= coinValue) && eligible.length > 0;
  const discount = free && canUse ? Math.min(...eligible.map(item => item.price)) : 0;
  const latest = account.orders[0];

  return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.title}>Sepetim</Text>
    {cart.length ? <>
      <Pressable accessibilityRole="button" style={[s.panel,s.headingRow]} onPress={onBranch}>
        <Icon name="location-outline" color={C.green}/>
        <View style={s.grow}><Text style={s.strong}>ROCAFF {branch.name}</Text><Text style={s.muted}>Şubeden teslim · ★ {branch.rating.toFixed(1)}</Text></View>
        <Text style={s.link}>Değiştir</Text>
      </Pressable>
      {cart.map(item => <View key={item.key} style={[s.panel,s.headingRow]}>
        <View style={s.grow}><Text style={s.strong}>{item.quantity} × {item.name}</Text><Text style={s.muted}>{[item.size,item.serve,item.lactoseFree && 'Laktozsuz süt',item.decaf && 'Kafeinsiz'].filter(Boolean).join(' · ')}</Text></View>
        <Text style={s.strong}>{money(item.price*item.quantity)}</Text>
        <IconButton name="trash-outline" label={`${item.name} ürününü sepetten kaldır`} onPress={() => onRemove(item.key)}/>
      </View>)}
      {canUse && <Button secondary title={free ? '✓ Kahve hakkı uygulandı' : account.free > 0 ? 'Ücretsiz kahve hakkını kullan' : '1.000 Ro-Coin ile kahve al'} onPress={() => setFree(!free)}/>}
      {discount > 0 && <Text style={s.muted}>Kahve hakkı indirimi · {money(discount)}</Text>}
      <View style={s.headingRow}><Text style={s.section}>Toplam</Text><Text style={s.price}>{money(subtotal-discount)}</Text></View>
      <Text style={s.muted}>Bu siparişle +{coins(earnedCoins(subtotal-discount))} Ro-Coin</Text>
      <Button title={`Siparişi oluştur · +${coins(earnedCoins(subtotal-discount))} Ro-Coin`} icon="bag-check-outline" onPress={() => {onPlace(free && canUse);setFree(false);}}/>
    </> : <>
      <Text style={s.muted}>Sepetin şu anda boş.</Text>
      <Button title="Kahvelere göz at" onPress={goHome} secondary/>
    </>}
    {latest && <><Text style={s.section}>Son sipariş</Text><Order order={latest}/></>}
  </ScrollView>;
}

function Order({order}) {
  const branch = branches.find(item => item.id === order.branch);
  return <View style={s.panel}>
    <View style={s.headingRow}><Text style={s.strong}>ROCAFF {branch?.name}</Text><Text style={s.branchRating}>★ {branch?.rating.toFixed(1)}</Text></View>
    <Text style={s.body}>{order.cart.map(item => `${item.quantity} × ${item.name}${item.lactoseFree ? ' · Laktozsuz süt' : ''}${item.decaf ? ' · Kafeinsiz' : ''}`).join(', ')}</Text>
    <Text style={s.muted}>{money(order.total)} · +{coins(order.earned)} Ro-Coin · {new Date(order.id).toLocaleDateString('tr-TR')}</Text>
  </View>;
}

function Rewards({account, openEvents, redeem, logout}) {
  async function invite() {
    const message = `ROCAFF’a benim davetimle katıl! Kayıt kodun: ${account.code}`;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({text:message});
        else await navigator.clipboard.writeText(account.code);
      } else {
        await Share.share({message});
      }
    } catch {
      // The visible code stays available when the share sheet is dismissed.
    }
  }

  return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.title}>Ro-Coin cüzdanım</Text>
    <View style={s.wallet}><Text style={s.walletLabel}>Ro-Coin bakiyen</Text><Text style={s.walletValue}>{coins(account.coins)}</Text><Text style={s.walletLabel}>₺1 harcama = 1,25 Ro-Coin</Text></View>
    <View style={s.panel}>
      <View style={s.headingRow}><Text style={s.section}>Kahve hakkı</Text><Text style={s.branchRating}>{account.free + Math.floor(account.coins/coinValue)} kullanılabilir</Text></View>
      <View style={s.progressTrack}><View style={[s.progressFill,{width:`${account.progress*10}%`}]}/></View>
      <Text style={s.body}>{account.progress}/10 ücretli sipariş · 10. siparişte 1 kahve hakkı</Text>
      <Button title="1.000 Ro-Coin ile kahve hakkı al" onPress={redeem} disabled={account.coins < coinValue} secondary/>
    </View>
    <View style={s.panel}>
      <Text style={s.section}>Arkadaşını davet et</Text>
      <Text style={s.body}>Arkadaşın kodunla üye olduğunda {referralBonus} Ro-Coin kazan.</Text>
      <Text selectable style={s.inviteCode}>{account.code}</Text>
      <Button title="Davet kodunu paylaş" icon="share-outline" onPress={invite} secondary/>
    </View>
    <Button title="Etkinlikleri gör" icon="calendar-outline" onPress={openEvents} secondary/>
    {account.orders.length > 0 && <><Text style={s.section}>Sipariş geçmişi</Text>{account.orders.map(order => <Order key={order.id} order={order}/>)}</>}
    <Button title="Çıkış yap" icon="log-out-outline" onPress={logout} secondary/>
  </ScrollView>;
}

function Events({account,onJoin}) {
  return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.title}>Etkinlikler</Text>
    {events.map(event => {
      const reservation = reservationFor(account,event.id);
      return <View key={event.id} style={s.eventCard}>
        <View style={s.eventCover}>
          <Image source={eventPhoto} style={[s.eventCoverImage,event.id === 'books' && s.eventImageBook]}/>
          <View style={s.eventRibbon}><Icon name={event.id === 'quiz' ? 'bulb-outline' : 'book-outline'} size={20}/><Text style={s.strong}>ROCAFF {event.branch}</Text></View>
        </View>
        <Text style={s.eventTitle}>{event.name}</Text>
        <Text style={s.eventCopy}>{event.desc}</Text>
        <View style={s.eventMeta}>
          <View><Text style={s.muted}>Tarih</Text><Text style={s.strong}>{event.day}</Text></View>
          <View><Text style={s.muted}>Başlangıç</Text><Text style={s.strong}>{event.hour}</Text></View>
        </View>
        {reservation
          ? <Text style={s.branchRating}>✓ Rezervasyonun hazır{reservation.method === 'branch' ? ` · Şubede ${money(eventPrice)}` : ''}</Text>
          : <>
            <Button title={`${coins(coinValue)} Ro-Coin ile katıl`} disabled={account.coins < coinValue} onPress={() => onJoin(event.id,'coins')}/>
            <Button secondary title={`Şubede ${money(eventPrice)} öde`} onPress={() => onJoin(event.id,'branch')}/>
          </>}
      </View>;
    })}
  </ScrollView>;
}

const tabs = [
  {id:'home',label:'Ana sayfa',icon:'home-outline'},
  {id:'events',label:'Etkinlik',icon:'calendar-outline'},
  {id:'cart',label:'Sepet',icon:'bag-handle-outline'},
  {id:'rewards',label:'Cüzdan',icon:'wallet-outline'},
];

function Nav({tab,onTab,count}) {
  const {width} = useWindowDimensions();
  const scroller = useRef(null);
  const itemWidth = Math.max(94,Math.floor((Math.min(width,620)-63)/4));
  useEffect(() => {
    const index = tabs.findIndex(item => item.id === tab);
    scroller.current?.scrollTo({x:Math.max(0,(index-1)*(itemWidth+4)),animated:true});
  },[tab,itemWidth]);
  return <View style={s.nav}><ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false}
    contentContainerStyle={s.navContent}>{tabs.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{selected:tab === item.id}} onPress={() => onTab(item.id)} style={[s.navItem,{width:itemWidth},tab === item.id && s.navActive]}>
    <Icon name={item.icon} color={tab === item.id ? C.brown : '#eee3db'} size={19}/>
    {item.id === 'cart' && count > 0 && <View style={s.cartBadge}><Text style={s.cartBadgeText}>{count}</Text></View>}
    <Text style={[s.navLabel,tab === item.id && s.navLabelActive]}>{item.label}</Text>
  </Pressable>)}</ScrollView></View>;
}

async function hashPassword(password,salt) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,`${salt}|${password}`);
}

function Rocaff() {
  const [data,setData] = useState(blank);
  const current = useRef(blank);
  const pending = useRef(Promise.resolve());
  const [loading,setLoading] = useState(true);
  const [auth,setAuth] = useState('');
  const [email,setEmail] = useState('');
  const [tab,setTab] = useState('home');
  const [homeVisit,setHomeVisit] = useState(0);
  const [product,setProduct] = useState(null);
  const [initialServe,setInitialServe] = useState('Fincanda');
  const [cart,setCart] = useState([]);
  const cartRef = useRef([]);
  const [branchModal,setBranchModal] = useState(false);
  const [coords,setCoords] = useState(null);
  const [locationState,setLocationState] = useState('idle');
  const locationAttempt = useRef(0);
  const [story,setStory] = useState(-1);
  const [seen,setSeen] = useState([]);
  const [flash,setFlash] = useState('');
  const flashTimer = useRef(null);
  const account = data.accounts[email];
  const branch = branches.find(item => item.id === account?.branch) ?? branches[0];

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then(value => {
      if (value) {
        current.current = JSON.parse(value);
        setData(current.current);
      }
    }).catch(() => Alert.alert('Veriler açılmadı','Cihazdaki ROCAFF verilerine erişilemedi.')).finally(() => setLoading(false));
    return () => clearTimeout(flashTimer.current);
  },[]);

  function commit(next) {
    current.current = next;
    setData(next);
    pending.current = pending.current.catch(() => {}).then(() => AsyncStorage.setItem(storageKey,JSON.stringify(next)));
    pending.current.catch(() => notify('Değişiklik cihazda saklanamadı.'));
    return pending.current;
  }

  function updateAccount(change,key=email) {
    const state = current.current;
    if (state.accounts[key]) commit({...state,accounts:{...state.accounts,[key]:change(state.accounts[key])}});
  }

  function notify(message) {
    clearTimeout(flashTimer.current);
    setFlash(message);
    flashTimer.current = setTimeout(() => setFlash(''),3000);
  }

  async function locate(key,force) {
    const attempt = ++locationAttempt.current;
    setLocationState('loading');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('permission');
      const point = await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      if (attempt !== locationAttempt.current) return;
      setCoords(point.coords);
      const nearest = branches.reduce((a,b) => distance(point.coords,a) < distance(point.coords,b) ? a : b);
      updateAccount(user => force || !user.branch ? {...user,branch:nearest.id} : user,key);
      setLocationState('ready');
    } catch {
      if (attempt === locationAttempt.current) setLocationState('unavailable');
    }
  }

  async function submit({name,email:key,password,invite}) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return 'Geçerli bir e-posta adresi gir.';
    if (auth === 'register') {
      if (!name || password.length < 6) return 'Adını ve en az 6 karakterli bir şifre gir.';
      const salt = Crypto.randomUUID();
      const secret = await hashPassword(password,salt);
      const state = current.current;
      if (state.accounts[key]) return 'Bu e-posta ile zaten bir hesap var.';
      const owner = invite && Object.keys(state.accounts).find(id => state.accounts[id].code === invite);
      if (invite && !owner) return 'Davet kodu bulunamadı.';
      const accounts = {...state.accounts,[key]:{name,secret,salt,code:`RO-${salt.toUpperCase()}`,coins:0,free:0,progress:0,orders:[],reservations:[],branch:null}};
      if (owner) accounts[owner] = {...accounts[owner],coins:accounts[owner].coins+referralBonus};
      await commit({...state,accounts});
    } else {
      const user = current.current.accounts[key];
      if (!user || user.secret !== await hashPassword(password,user.salt)) return 'E-posta veya şifre hatalı.';
    }
    setEmail(key);
    setAuth('');
    setTab('home');
    locate(key,false);
    return '';
  }

  function selectTab(id) {
    setProduct(null);
    setTab(id);
  }

  function openProduct(item,serve='Fincanda') {
    setInitialServe(serve);
    setProduct(item);
  }

  function add(item) {
    const key = `${item.product}|${item.serve}|${item.size}|${item.lactoseFree}|${item.decaf}`;
    const present = cartRef.current.some(entry => entry.key === key);
    const next = present ? cartRef.current.map(entry => entry.key === key ? {...entry,quantity:entry.quantity+item.quantity} : entry) : [...cartRef.current,{...item,key}];
    cartRef.current = next;
    setCart(next);
    notify(`${item.name} sepete eklendi.`);
  }

  function order(useFree) {
    const items = cartRef.current;
    if (!items.length) return;
    cartRef.current = [];
    setCart([]);
    updateAccount(user => placeOrder(user,items,branch.id,useFree));
    notify(`Siparişin kaydedildi · ROCAFF ${branch.name}`);
  }

  function review(id,rating,comment) {
    const state = current.current;
    const old = state.reviews.filter(entry => entry.email !== email || entry.product !== id);
    commit({...state,reviews:[{id:Crypto.randomUUID(),product:id,rating,text:comment,author:account.name,email},...old]});
    notify('Yorumun yayınlandı.');
  }

  function redeem() {
    updateAccount(user => user.coins >= coinValue ? {...user,coins:user.coins-coinValue,free:user.free+1} : user);
  }

  function join(id,method) {
    updateAccount(user => reserveEvent(user,id,method));
  }

  function logout() {
    locationAttempt.current += 1;
    setEmail('');
    setCoords(null);
    setLocationState('idle');
    setProduct(null);
    setFlash('');
    setSeen([]);
    cartRef.current = [];
    setCart([]);
  }

  function openStory(index) {
    setStory(index);
    setSeen(previous => previous.includes(index) ? previous : [...previous,index]);
  }

  if (loading) return <SafeAreaView style={[s.safe,s.loading]}><ActivityIndicator color={C.green}/></SafeAreaView>;
  if (!account) return auth ? <Auth key={auth} mode={auth} onClose={() => setAuth('')} onSubmit={submit}/> : <Intro onAuth={setAuth}/>;

  return <SafeAreaView style={s.safe}>
    <View style={s.shell}>
      <View style={s.top}>
        <Logo small onPress={() => {setHomeVisit(value => value+1);selectTab('home');}}/>
        <Text numberOfLines={1} style={s.greeting}>Merhaba, {account.name}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${coins(account.coins)} Ro-Coin, cüzdanı aç`} onPress={() => selectTab('rewards')} style={s.balance}>
          <Icon name="leaf-outline" size={16} color={C.green}/><Text style={s.balanceText}>{coins(account.coins)} Ro-Coin</Text>
        </Pressable>
      </View>
      <View style={s.grow}>
        {product ? <Product key={product.id} item={product} initialServe={initialServe} reviews={data.reviews} onBack={() => setProduct(null)} onAdd={add} onReview={review}/>
          : tab === 'home' ? <Home key={homeVisit} branch={branch} products={menu} reviews={data.reviews} openProduct={openProduct}
            openBranches={() => setBranchModal(true)} openStory={openStory} seen={seen} goEvents={() => selectTab('events')}/>
          : tab === 'cart' ? <Cart account={account} cart={cart} branch={branch} goHome={() => selectTab('home')} onBranch={() => setBranchModal(true)}
            onRemove={key => {cartRef.current=cartRef.current.filter(item => item.key !== key);setCart(cartRef.current);}} onPlace={order}/>
          : tab === 'events' ? <Events account={account} onJoin={join}/>
          : <Rewards account={account} openEvents={() => selectTab('events')} redeem={redeem} logout={logout}/>}
      </View>
      {flash ? <View pointerEvents="none" style={s.flash} accessibilityLiveRegion="polite"><Text style={s.white}>{flash}</Text></View> : null}
      <Nav tab={tab} onTab={selectTab} count={cart.reduce((sum,item) => sum+item.quantity,0)}/>
    </View>
    {branchModal && <BranchModal selected={branch} coords={coords} locationState={locationState} onClose={() => setBranchModal(false)}
      onLocate={() => locate(email,true)} onSelect={id => {
        locationAttempt.current += 1;
        setLocationState(coords ? 'ready' : 'idle');
        updateAccount(user => ({...user,branch:id}));setBranchModal(false);
      }}/>}
    {story >= 0 && <StoryModal index={story} onSelect={openStory} onClose={() => setStory(-1)} onOpen={item => {setStory(-1);if (item) openProduct(item);else selectTab('events');}}/>}
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><Rocaff/></SafeAreaProvider>;
}
